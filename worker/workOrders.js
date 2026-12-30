import {check,json} from './common.js';
import {audit} from './audit.js';
import {requireAccess} from './access.js';
import {isAdmin} from '../FrontEnd/src/domain/access.mjs';
import {colors} from '../FrontEnd/src/domain/planning.mjs';
import {workStatuses,workPriorities,evidenceLimit} from '../FrontEnd/src/domain/workOrders.mjs';
import {workOrderStatements} from './workOrderCreation.js';

const stampAfter=old=>new Date(Math.max(Date.now(),Date.parse(old || 0)+1 || 0)).toISOString();
const text=(value,max,label)=>{check(typeof value==='string' && value.length<=max,400,label+' geçersiz.');return value.trim();};
// Used by writes too, so an assignment removed while an upload is in flight is respected.
function scope(alias='w',write=false){return `EXISTS(SELECT 1 FROM users actor LEFT JOIN roles r ON r.id=actor.role WHERE actor.id=? AND (actor.role='admin' OR (r.is_archived=0 AND json_extract(r.permissions,'$.jobs') IN (${write?"'write'":"'read','write'"}) AND EXISTS(SELECT 1 FROM work_order_assignments wa WHERE wa.work_order_id=${alias}.id AND wa.user_id=actor.id))))`;}
const accessible=async(db,user,id,write=false)=>{requireAccess(user,'jobs',write?'write':'read');const row=await db.prepare('SELECT w.* FROM work_orders w WHERE w.id=? AND '+scope('w',write)).bind(id,user.id).first();check(row,404,'İş bulunamadı veya bu işe erişiminiz yok.');return row;};
async function present(db,user,rows){
 if(!rows.length)return [];
 const ids=JSON.stringify(rows.map(row=>row.id));
 const {results}=await db.prepare('SELECT a.work_order_id,u.id,u.name,u.username FROM work_order_assignments a JOIN users u ON u.id=a.user_id WHERE a.work_order_id IN(SELECT value FROM json_each(?)) ORDER BY u.name').bind(ids).all();
 return rows.map(row=>({...row,scope_items:JSON.parse(row.scope_items),assignees:results.filter(a=>a.work_order_id===row.id).map(({work_order_id,...user})=>user),can_manage:isAdmin(user),can_contribute:isAdmin(user) || user.permissions?.jobs==='write'}));
}
function pagination(params){const page=Number(params.get('page') || 1),perPage=Number(params.get('perPage') || 30);check(Number.isSafeInteger(page) && page>0 && page<=100000 && Number.isSafeInteger(perPage) && perPage>0 && perPage<=200,400,'Sayfalama geçersiz.');return {page,perPage};}
export async function listOrders(db,user,params){
 requireAccess(user,'jobs');const {page,perPage}=pagination(params),parts=[scope()],values=[user.id];
 const customer=params.get('customer'),status=params.get('status'),search=params.get('search');
 if(customer){parts.push('w.customer_id=?');values.push(customer);}
 if(status){check(workStatuses.includes(status),400);parts.push('w.status=?');values.push(status);}
 if(search){check(search.length<=200,400);parts.push('(instr(lower(w.title),lower(?))>0 OR instr(lower(w.customer_name),lower(?))>0 OR instr(lower(w.invoice_number),lower(?))>0)');values.push(search,search,search);}
 const where=' FROM work_orders w WHERE '+parts.join(' AND ');
 const [count,data]=await db.batch([db.prepare('SELECT count(*) n'+where).bind(...values),db.prepare('SELECT w.*'+where+' ORDER BY w.updated DESC,w.id LIMIT ? OFFSET ?').bind(...values,perPage,(page-1)*perPage)]);
 return json({items:await present(db,user,data.results),page,perPage,totalItems:count.results[0].n,totalPages:Math.ceil(count.results[0].n/perPage)});
}
export async function orderDetails(db,user,id){
 const row=await accessible(db,user,id);const [job]=await present(db,user,[row]);
 if(isAdmin(user)){job.latest_quote=await db.prepare("SELECT id,status,version,archived,deleted_at FROM invoices WHERE id=? OR original_invoice=? ORDER BY version DESC,created DESC LIMIT 1").bind(row.invoice_root,row.invoice_root).first();}
 return json(job);
}
export async function assignees(db,user){
 check(isAdmin(user),403);const {results}=await db.prepare("SELECT u.id,u.name,u.username,u.role FROM users u LEFT JOIN roles r ON r.id=u.role WHERE u.role='admin' OR (r.is_archived=0 AND json_extract(r.permissions,'$.jobs') IN('read','write')) ORDER BY u.name LIMIT 2000").all();return json({items:results});
}
export async function invoiceOrder(req,db,user,invoiceId){
 requireAccess(user,'jobs');requireAccess(user,'invoices');const invoice=await db.prepare('SELECT id,original_invoice,status,updated FROM invoices WHERE id=?').bind(invoiceId).first();check(invoice,404);
 const root=invoice.original_invoice || invoice.id;
 if(req.method==='POST'){
  check(isAdmin(user),403);const body=await smallJson(req);check(body.expectedUpdated===invoice.updated,409,'Teklif değişmiş. Yeniden açın.');
  check(invoice.status==='Onaylandı',409,'Yalnızca kabul edilmiş teklif iş emrine dönüşür.');
  await db.batch(workOrderStatements(db,user,invoiceId,invoice.updated));
 }
 const row=await db.prepare('SELECT w.* FROM work_orders w WHERE w.invoice_root=? AND '+scope()).bind(root,user.id).first();
 if(req.method==='POST')check(row,409,'Teklifin güncel ve aktif kabul edilen sürümünü açın.');
 return json({job:row?(await present(db,user,[row]))[0]:null});
}
async function boundedBody(req,max){
 check(Number(req.headers.get('Content-Length') || 0)<=max,413,'Dosya veya istek boyutu sınırı aşıldı.');
 const reader=req.body?.getReader();check(reader,400);const chunks=[];let total=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();check(false,413,'Dosya veya istek boyutu sınırı aşıldı.');}chunks.push(value);}}finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
async function smallJson(req){check(req.headers.get('Content-Type')?.startsWith('application/json'),415);const bytes=await boundedBody(req,65536);let value;try{value=JSON.parse(new TextDecoder().decode(bytes));}catch{check(false,400,'Geçersiz veri.');}check(value && typeof value==='object' && !Array.isArray(value),400);return value;}

function validTimestamp(value){
 const match=/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!match || Number(match[1])<1000 || Number(match[4])>23 || Number(match[5])>59 || Number(match[6] || 0)>59 || !Number.isFinite(Date.parse(value)))return false;
 const date=new Date(Date.UTC(+match[1],+match[2]-1,+match[3]));
 if(date.toISOString().slice(0,10)!==value.slice(0,10))return false;
 if(match[7]!=='Z'){const hours=Number(match[7].slice(1,3)),minutes=Number(match[7].slice(4));if(hours>14 || minutes>59 || (hours===14 && minutes))return false;}
 return true;
}
export async function updateOrder(req,db,user,id){
 const old=await accessible(db,user,id,true),input=await smallJson(req);check(input.expectedUpdated===old.updated,409,'İş başka bir işlemle değişmiş. Güncel kaydı yeniden açın.');
 const admin=isAdmin(user),allowed=admin?['title','description','customer_address','contact_name','contact_phone','status','priority','start_at','end_at','calendar_color','cancellation_reason','assignee_ids']:['status'];
 check(Object.keys(input).every(key=>key==='expectedUpdated' || allowed.includes(key)),403,'Bu alanları yalnızca yönetici değiştirebilir.');
 const fields={};for(const [key,max] of Object.entries({title:300,description:10000,customer_address:2000,contact_name:300,contact_phone:100,cancellation_reason:1000}))if(key in input)fields[key]=text(input[key],max,key);
 if('title' in fields)check(fields.title,400,'İş başlığı zorunludur.');
 if('status' in input){check(workStatuses.includes(input.status),400);if(!admin)check(['Devam Ediyor','Bekliyor','Tamamlandı'].includes(input.status) && !['İptal Edildi','Tamamlandı'].includes(old.status),403,'Bu durum değişikliğini yönetici yapmalı.');fields.status=input.status;}
 if('priority' in input){check(workPriorities.includes(input.priority),400);fields.priority=input.priority;}
 if('calendar_color' in input){check(['auto',...colors.map(([key])=>key)].includes(input.calendar_color),400);fields.calendar_color=input.calendar_color;}
 for(const field of ['start_at','end_at'])if(field in input){check(typeof input[field]==='string' && (input[field]==='' || validTimestamp(input[field])),400,'Tarih geçersiz.');fields[field]=input[field]?new Date(input[field]).toISOString():'';}
 const merged={...old,...fields};check(Boolean(merged.start_at)===Boolean(merged.end_at),400,'Başlangıç ve bitişi birlikte girin.');
 if(merged.start_at)check(Date.parse(merged.end_at)>=Date.parse(merged.start_at),400,'Bitiş başlangıçtan önce olamaz.');
 if(merged.status==='Planlama bekliyor' && merged.start_at)fields.status='Planlandı';
 if(['Planlandı','Devam Ediyor','Tamamlandı'].includes(fields.status || merged.status))check(merged.start_at,400,'Bu durum için önce çalışma zamanını planlayın.');
 if(merged.status==='İptal Edildi')check(merged.cancellation_reason.trim(),400,'İptal nedenini girin.');
 else fields.cancellation_reason='';
 const stamp=stampAfter(old.updated);fields.completed_at=(fields.status || merged.status)==='Tamamlandı'?(old.completed_at || stamp):'';fields.updated=stamp;
 let assigned;
 if('assignee_ids' in input){check(Array.isArray(input.assignee_ids) && input.assignee_ids.length<=30 && input.assignee_ids.every(id=>typeof id==='string'),400,'En fazla 30 çalışan seçilebilir.');assigned=[...new Set(input.assignee_ids)];const {results}=await db.prepare("SELECT u.id FROM users u LEFT JOIN roles r ON r.id=u.role WHERE u.id IN(SELECT value FROM json_each(?)) AND (u.role='admin' OR (r.is_archived=0 AND json_extract(r.permissions,'$.jobs') IN('read','write')))").bind(JSON.stringify(assigned)).all();check(results.length===assigned.length,400,'Seçilen hesabın iş emirleri erişimi yok.');}
 const operationId=crypto.randomUUID(),keys=Object.keys(fields),statements=[db.prepare('UPDATE work_orders AS w SET '+keys.map(key=>key+'=?').join(',')+' WHERE w.id=? AND w.updated=? AND '+scope('w',true)+(admin?" AND EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin')":'')+' RETURNING *').bind(...keys.map(key=>fields[key]),id,old.updated,user.id,...(admin?[user.id]:[])),audit(db,user,'work_order.update',id,id,{actorName:user.name || user.username,changes:keys.filter(key=>!['updated','completed_at'].includes(key) && old[key]!==fields[key]).map(field=>({field,previousValue:old[field],newValue:fields[field]})),...(assigned?{assignee_ids:assigned}:{})},true,operationId)];
 if(assigned){const guard="EXISTS(SELECT 1 FROM audit_log WHERE id=?)";statements.push(db.prepare('DELETE FROM work_order_assignments WHERE work_order_id=? AND '+guard).bind(id,operationId));for(const target of assigned)statements.push(db.prepare('INSERT INTO work_order_assignments(work_order_id,user_id) SELECT ?,? WHERE '+guard).bind(id,target,operationId));}
 const [result]=await db.batch(statements);check(result.results.length,409,'İş veya yetkiniz değişmiş. Güncel kaydı yeniden açın.');return json((await present(db,user,result.results))[0]);
}
export async function orderHistory(db,user,id,params){await accessible(db,user,id);const {page,perPage}=pagination(params);const where=" FROM audit_log WHERE root_id=? AND action LIKE 'work_order.%'";const [count,rows]=await db.batch([db.prepare('SELECT count(*) n'+where).bind(id),db.prepare('SELECT id,action,details,created'+where+' ORDER BY created DESC,id DESC LIMIT ? OFFSET ?').bind(id,perPage,(page-1)*perPage)]);return json({items:rows.results.map(row=>({...row,details:JSON.parse(row.details)})),page,totalPages:Math.ceil(count.results[0].n/perPage),totalItems:count.results[0].n});}

const fileView=row=>{const {storage_key,request_id,...visible}=row;return {...visible,url:'/api/work-orders/'+row.work_order_id+'/evidence/'+row.id+'/file'};};
export async function listEvidence(db,user,id){await accessible(db,user,id);const {results}=await db.prepare("SELECT * FROM work_order_evidence WHERE work_order_id=?"+(isAdmin(user)?'':" AND deleted_at=''")+' ORDER BY created DESC,id DESC LIMIT 500').bind(id).all();return json({items:results.map(fileView)});}
async function fileType(file){
 const b=new Uint8Array(await file.slice(0,64).arrayBuffer()),ascii=new TextDecoder().decode(b);let type;
 if(b[0]===255 && b[1]===216 && b[2]===255)type='image/jpeg';
 else if(b[0]===137 && ascii.slice(1,4)==='PNG' && b[4]===13 && b[5]===10 && b[6]===26 && b[7]===10)type='image/png';
 else if(ascii.startsWith('RIFF') && ascii.slice(8,12)==='WEBP')type='image/webp';
 else if(ascii.startsWith('%PDF-'))type='application/pdf';
 else if(ascii.slice(4,8)==='ftyp' && /^(heic|heix|hevc|hevx|mif1|msf1)$/.test(ascii.slice(8,12)))type='image/heic';
 check(type,415,'JPEG, PNG, WEBP, HEIC veya PDF dosyası seçin.');return type;
}
export async function uploadEvidence(req,{DB,FILES},user,id){
 await accessible(DB,user,id,true);const contentType=req.headers.get('Content-Type');check(contentType?.startsWith('multipart/form-data'),415);
 const bytes=await boundedBody(req,evidenceLimit+65536);let form;try{form=await new Response(bytes,{headers:{'Content-Type':contentType}}).formData();}catch{check(false,400,'Dosya okunamadı.');}
 const files=form.getAll('file');check(files.length===1 && files[0] instanceof File,400,'Her istekte bir dosya gönderin.');const file=files[0];check(file.size>0 && file.size<=evidenceLimit,413,'Dosya en fazla 15 MB olabilir.');
 const requestId=text(form.get('request_id'),80,'Yükleme kimliği');check(/^[a-zA-Z0-9_-]{16,80}$/.test(requestId),400,'Yükleme kimliği geçersiz.');const caption=text(form.get('caption') || '',2000,'Açıklama');
 const originalName=file.name.replace(/[\x00-\x1f\x7f]/g,'').slice(0,180) || 'dosya';const type=await fileType(file);
 const previous=await DB.prepare('SELECT * FROM work_order_evidence WHERE work_order_id=? AND uploader_id=? AND request_id=?').bind(id,user.id,requestId).first();
 if(previous){check(!previous.deleted_at,409,'Bu dosya yönetici tarafından arşivlenmiş. İş dosyasını yenileyin.');check(previous.original_name===originalName && previous.size===file.size && previous.content_type===type,409,'Bu yükleme kimliği farklı dosya için kullanılmış.');return json(fileView(previous));}
 const evidenceId=crypto.randomUUID(),key='work-evidence/'+id+'/'+evidenceId,stamp=new Date().toISOString();
 await FILES.put(key,file.stream(),{httpMetadata:{contentType:type}});
 try{
 const [result]=await DB.batch([DB.prepare(`INSERT INTO work_order_evidence(id,work_order_id,uploader_id,uploader_name,request_id,storage_key,original_name,content_type,size,caption,kind,created,updated)
 SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? FROM work_orders w WHERE w.id=? AND ${scope('w',true)} AND (SELECT count(*) FROM work_order_evidence WHERE work_order_id=w.id)<500
 ON CONFLICT(work_order_id,uploader_id,request_id) DO NOTHING RETURNING *`).bind(evidenceId,id,user.id,user.name || user.username,requestId,key,originalName,type,file.size,caption,type==='application/pdf'?'document':'photo',stamp,stamp,id,user.id),audit(DB,user,'work_order.evidence_add',evidenceId,id,{actorName:user.name || user.username,name:originalName,caption},true)]);
 if(result.results.length)return json(fileView(result.results[0]));
 await FILES.delete(key);await accessible(DB,user,id,true);const existing=await DB.prepare('SELECT * FROM work_order_evidence WHERE work_order_id=? AND uploader_id=? AND request_id=?').bind(id,user.id,requestId).first();check(existing,409,'Yükleme kaydedilemedi veya bu işin 500 dosya sınırına ulaşıldı.');check(existing.original_name===originalName && existing.size===file.size && existing.content_type===type,409,'Yükleme kimliği farklı dosya için kullanılmış.');return json(fileView(existing));
 }catch(error){
 // If the commit outcome cannot be read, retain the object for a safe idempotent retry.
 try{const stored=await DB.prepare('SELECT id FROM work_order_evidence WHERE storage_key=?').bind(key).first();if(!stored)await FILES.delete(key);}catch{}
 throw error;
 }
}
export async function editEvidence(req,db,user,id,evidenceId){
 await accessible(db,user,id,true);const row=await db.prepare('SELECT * FROM work_order_evidence WHERE id=? AND work_order_id=?').bind(evidenceId,id).first();check(row,404);const input=await smallJson(req);check(input.expectedUpdated===row.updated,409,'Belge değişmiş. Listeyi yenileyin.');
 check(Object.keys(input).every(key=>['expectedUpdated','caption','deleted'].includes(key)),400);check(isAdmin(user) || row.uploader_id===user.id && !row.deleted_at,403,'Yalnızca kendi yüklediğiniz dosyanın açıklamasını düzenleyebilirsiniz.');
 if('deleted' in input)check(isAdmin(user) && typeof input.deleted==='boolean',403,'Dosyaları yalnızca yönetici arşivleyebilir.');
 const caption='caption' in input?text(input.caption,2000,'Açıklama'):row.caption,stamp=stampAfter(row.updated),deleted='deleted' in input?(input.deleted?stamp:''):row.deleted_at;
 const [result]=await db.batch([db.prepare(`UPDATE work_order_evidence SET caption=?,deleted_at=?,deleted_by=?,updated=? WHERE id=? AND updated=? AND EXISTS(SELECT 1 FROM work_orders w WHERE w.id=work_order_id AND ${scope('w',true)}) AND EXISTS(SELECT 1 FROM users actor WHERE actor.id=? AND (actor.role='admin' OR (?=0 AND uploader_id=actor.id AND deleted_at=''))) RETURNING *`).bind(caption,deleted,deleted?user.id:'',stamp,evidenceId,row.updated,user.id,user.id,'deleted' in input?1:0),audit(db,user,'work_order.evidence_update',evidenceId,id,{actorName:user.name || user.username,name:row.original_name,previousCaption:row.caption,caption,archived:!!deleted},true)]);check(result.results.length,409,'Belge veya yetkiniz değişmiş.');return json(fileView(result.results[0]));
}
export async function evidenceFile({DB,FILES},user,id,evidenceId){
 await accessible(DB,user,id);const row=await DB.prepare('SELECT * FROM work_order_evidence WHERE id=? AND work_order_id=?').bind(evidenceId,id).first();check(row && (!row.deleted_at || isAdmin(user)),404);
 const file=await FILES.get(row.storage_key);check(file,404,'Dosya bulunamadı.');return new Response(file.body,{headers:{'Content-Type':row.content_type,'Content-Length':String(row.size),'Content-Disposition':(row.content_type==='image/heic'?'attachment':'inline')+"; filename*=UTF-8''"+encodeURIComponent(row.original_name),'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
}
