import {check,json} from './common.js';
import {auditGroups} from '../FrontEnd/src/domain/audit.mjs';
import {validPurchaseDay} from '../FrontEnd/src/domain/purchases.mjs';
export async function activityLog(db,params){
 const page=Number(params.get('page') || 1),perPage=Number(params.get('perPage') || 25),group=params.get('group') || '',q=params.get('q') || '',entity=params.get('entity') || '',from=params.get('from') || '',to=params.get('to') || '';
 check(Number.isSafeInteger(page) && page>0 && page<=100000 && Number.isInteger(perPage) && perPage>0 && perPage<=100 && q.length<=200 && entity.length<=100,400,'Filtre veya sayfa geçersiz.');
 check(!group || auditGroups.some(([id])=>id===group),400);check((!from || validPurchaseDay(from)) && (!to || validPurchaseDay(to)) && (!from || !to || from<=to),400,'Tarih aralığı geçersiz.');
 const where=[],args=[];
 if(group){where.push('a.action LIKE ?');args.push(group+'.%');}
 if(entity){where.push('(a.entity_id=? OR a.root_id=?)');args.push(entity,entity);}
 if(from){where.push('a.created>=?');args.push(new Date(from+'T00:00:00+03:00').toISOString());}
 if(to){where.push('a.created<?');args.push(new Date(Date.parse(to+'T00:00:00+03:00')+86400000).toISOString());}
 if(q){where.push("(a.entity_id LIKE ? OR a.action LIKE ? OR coalesce(json_extract(a.details,'$.title'),'') LIKE ? OR coalesce(json_extract(a.details,'$.actorName'),u.name,u.username,'') LIKE ?)");args.push(...Array(4).fill('%'+q+'%'));}
 const sql=' FROM audit_log a LEFT JOIN users u ON u.id=a.actor_id'+(where.length?' WHERE '+where.join(' AND '):'');
 const [count,rows]=await db.batch([db.prepare('SELECT count(*) n'+sql).bind(...args),db.prepare("SELECT a.id,a.actor_id,a.action,a.entity_id,a.root_id,a.details,a.created,coalesce(json_extract(a.details,'$.actorName'),u.name,u.username,a.actor_id) actor_name"+sql+' ORDER BY a.created DESC,a.id DESC LIMIT ? OFFSET ?').bind(...args,perPage,(page-1)*perPage)]);
 return json({items:rows.results.map(row=>({...row,details:JSON.parse(row.details)})),page,totalItems:count.results[0].n,totalPages:Math.ceil(count.results[0].n/perPage)});
}
