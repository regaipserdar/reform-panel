import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {calculateSheet} from '../FrontEnd/src/domain/accounting.mjs';
let app,url,DB,admin,operator,viewer,customer,supplier,product,quote,sheet;
const password=crypto.randomUUID();const endpoint=(table,id='')=>'/api/collections/'+table+'/records'+(id?'/'+id:'');
async function request(path,method='GET',body,cookie=admin){const res=await fetch(new URL(path,url),{method,headers:{'X-Reform-Request':'1','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined});return {res,data:res.status===204?null:await res.json()};}
async function send(path,method='GET',body,status=200,cookie=admin){const {res,data}=await request(path,method,body,cookie);assert.equal(res.status,status,method+' '+path+' '+JSON.stringify(data));return data;}
const login=async identity=>(await request('/api/collections/users/auth-with-password','POST',{identity,password},null)).res.headers.get('set-cookie').split(';')[0];
const manual=(extra={})=>({id:crypto.randomUUID(),title:'Montaj işçiliği',category:'Montaj',direction:'payable',amount:1500,paid_amount:500,currency:'TRY',due_date:'2027-01-05',payment_date:'2026-01-01',counterparty:'Uygulama ekibi',...extra});
const payload=(s,extra={})=>({expectedUpdated:s.updated,base_currency:s.base_currency,basis:s.basis,sale_vat_mode:s.sale_vat_mode,fx_rates:s.fx_rates,lines:s.lines,note:s.note,...extra});
before(async()=>{({app,url,DB}=await fixture(password));await DB.prepare("INSERT INTO users(id,name,username,email,password,role) SELECT 'operator','Operasyon','operator','operator@example.test',password,'operator' FROM users WHERE id='admin'").run();admin=await login('admin');operator=await login('operator');viewer=await login('viewer');customer=await send(endpoint('customers'),'POST',{name:'Muhasebe örnek müşteri'});supplier=await send(endpoint('supplier'),'POST',{supplier_name:'Tedarikçi A'});product=await send(endpoint('products'),'POST',{product_name:'Dedektör',product_code:'AC-001',stock_quantity:20,purchase_price_excl_vat:40,purchase_price_incl_vat:48,sales_price_incl_vat:120,kdv_vat_rate:20,currency:'USD',supplier:supplier.id});quote=await send(endpoint('invoices'),'POST',{title:'Fabrika kurulumu',invoice_number:'ACC-001',customer:customer.id,version:1,status:'Onaylandı',currency:'TRY',total_amount:{TRY:12000},amount_try:12000,products:[{id:product.id,product_name:'Dedektör',product_code:'AC-001',quantity:2,unitPrice:120,currency:'USD',selectedStockType:'adet'}],rate_snapshot:{date:'12/29/2026',currencies:{USD:{forexSelling:50}}}});});
after(async()=>await app?.close());

test('accounting routes are administrator-only for both fixed non-admin roles',async()=>{
 for(const user of [operator,viewer])for(const [path,method,body] of [['ledger','GET'],['references','GET'],['entries','POST',manual()],['sheets','POST',{invoice_id:quote.id,expectedUpdated:quote.updated}],['entries/missing','PATCH',{}],['sheets/missing/history','GET']])await send('/api/accounting/'+path,method,body,403,user);
});
test('ledger unifies existing payments once and totals each currency before pagination',async()=>{
 const event=await send(endpoint('events'),'POST',{title:'Teslim tahsilatı',description:'Kontrol',start_date:'2027-01-01T10:00:00Z',end_date:'2027-01-01T11:00:00Z',customer_id:[customer.id],invoice_id:[quote.id],payment_mode:'receivable',payment_amount:100.30,paid_amount:30.10,payment_currency:'TRY',payment_due_date:'2027-01-04',payment_date:'2026-01-01'});
 const car=await send(endpoint('vehicles'),'POST',{plate_number:'34 ACC 001'});await send(endpoint('vehicle_maintenance'),'POST',{vehicle:car.id,title:'Bakım ödemesi',quantity:1,unit_cost:10,labor_cost:0,payment_mode:'payable',payment_amount:20.10,paid_amount:10.10,payment_currency:'TRY',payment_due_date:'2027-01-04',payment_date:'2026-01-01'});
 await send('/api/accounting/entries','POST',manual({title:'Döviz tahsilatı',currency:'USD',direction:'receivable',amount:25,paid_amount:0,payment_date:''}));const all=await send('/api/accounting/ledger?perPage=1');assert.equal(all.totalItems,3);assert.equal(all.items.length,1);const tr=all.totals.find(t=>t.currency==='TRY');assert.equal(tr.income,100.30);assert.equal(tr.expense,20.10);assert.equal(tr.received,30.10);assert.equal(tr.paid,10.10);assert.equal(all.totals.find(t=>t.currency==='USD').income,25);
 const filtered=await send('/api/accounting/ledger?source=events');assert.equal(filtered.items[0].remaining,70.2);assert.equal(filtered.items[0].counterparty,customer.name);assert.deepEqual(filtered.items[0].invoice_ids,[quote.id]);await send(endpoint('events',event.id),'PATCH',{expectedUpdated:event.updated,status:'İptal Edildi',cancellation_reason:'Ertelendi'});assert.equal((await send('/api/accounting/ledger?source=events')).totals[0].received,30.10);
});
test('manual cash entries validate dates, paid totals and links, and retry without duplication',async()=>{
 const input=manual({customer_id:customer.id,invoice_id:quote.id}),row=await send('/api/accounting/entries','POST',input);assert.equal((await send('/api/accounting/entries','POST',input)).id,row.id);assert.equal((await send('/api/accounting/entries/'+row.id+'/history')).items.length,1);
 for(const patch of [{amount:200.001},{amount:-1},{paid_amount:2000},{payment_date:''},{due_date:''},{payment_date:'2200-01-01'},{currency:'USD'},{direction:'receivable'},{is_archived:true}])await send('/api/accounting/entries/'+row.id,'PATCH',{...patch,expectedUpdated:row.updated},400);
 const changed=await send('/api/accounting/entries/'+row.id,'PATCH',{expectedUpdated:row.updated,paid_amount:1500,payment_date:'2026-01-02'});assert.equal(changed.paid_amount,1500);await send('/api/accounting/entries/'+row.id,'PATCH',{expectedUpdated:row.updated,note:'Eski yazı'},409);
 const zero=await send('/api/accounting/entries','POST',manual({paid_amount:0,payment_date:''}));const archived=await send('/api/accounting/entries/'+zero.id,'PATCH',{expectedUpdated:zero.updated,is_archived:true});assert(archived.is_archived);assert((await send('/api/accounting/ledger?archived=true')).items.some(r=>r.id===zero.id));await send('/api/accounting/entries/'+zero.id,'PATCH',{expectedUpdated:archived.updated,is_archived:false});
});
test('quote cost sheet snapshots supplier purchases and original sale lines only once',async()=>{
 sheet=await send('/api/accounting/sheets','POST',{invoice_id:quote.id,expectedUpdated:quote.updated});assert.equal(sheet.sale_vat_mode,'unknown');assert.equal(sheet.totals.profit,null);assert.equal(sheet.lines[0].purchase_unit,40);assert.equal(sheet.lines[0].sale_unit,120);assert.equal(sheet.lines[0].supplier_name,'Tedarikçi A');assert.equal(sheet.fx_rates.USD,50);
 assert.equal((await send('/api/accounting/sheets','POST',{invoice_id:quote.id,expectedUpdated:quote.updated})).id,sheet.id);await send(endpoint('products',product.id),'PATCH',{purchase_price_excl_vat:60});const read=await send('/api/accounting/sheets/'+sheet.id);assert.equal(read.lines[0].purchase_unit,40);assert.equal((await send('/api/accounting/sheets/'+sheet.id+'/history')).items.length,1);
});
test('cost sheet converts frozen currencies, treats VAT explicitly and supports manual man-day rows',async()=>{
 sheet=await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{sale_vat_mode:'included'}));assert.equal(sheet.totals.cost,4000);assert.equal(sheet.totals.sale,10000);assert.equal(sheet.totals.profit,6000);assert.equal(sheet.totals.margin,60);
 const line={id:crypto.randomUUID(),source:'manual',kind:'Adam/gün',title:'Montaj ekibi',unit:'adam/gün',supplier_id:'',supplier_name:'Saha ekibi',purchase_quantity:2.5,sale_quantity:2.5,purchase_unit:1000,sale_unit:1800,purchase_currency:'TRY',sale_currency:'TRY',purchase_vat_rate:0,sale_vat_rate:20,note:'İki kişi + yarım gün'};
 sheet=await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{lines:[...sheet.lines,line]}));assert.equal(sheet.totals.cost,6500);assert.equal(sheet.totals.sale,13750);assert.equal(sheet.totals.profit,7250);const reread=await send('/api/accounting/sheets/'+sheet.id);assert.equal(reread.lines[1].kind,'Adam/gün');
 const gross=await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{basis:'gross'}));assert.equal(gross.totals.cost,7300);assert.equal(gross.totals.sale,16500);assert.equal(gross.totals.profit,9200);sheet=gross;
 const source=await send(endpoint('invoices',quote.id));assert.equal(source.products.length,1);assert.equal(source.products[0].unitPrice,120);assert.equal((await send(endpoint('products',product.id))).stock_quantity,20);
});
test('source sale rows cannot be changed or removed; missing costs and FX never become zero profit',async()=>{
 const line=sheet.lines[0];for(const patch of [{sale_unit:1},{sale_quantity:0},{sale_currency:'EUR'},{title:'Yanlış kaynak'}])await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{lines:[{...line,...patch},sheet.lines[1]]}),400);
 await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{lines:[sheet.lines[1]]}),400);await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{fx_rates:{TRY:2}}),400);await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{lines:[line,line]}),400);
 const missing=await send('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{fx_rates:{TRY:1},lines:[{...line,purchase_unit:null},sheet.lines[1]]}));assert.equal(missing.totals.profit,null);assert.equal(missing.totals.cost,null);assert(missing.totals.rows[0].problems.some(p=>p.includes('kuru eksik')));sheet=missing;
});
test('concurrent accounting writes retain one winner and one audit, versions keep separate sheets',async()=>{
 const responses=await Promise.all(['Birinci','İkinci'].map(note=>request('/api/accounting/sheets/'+sheet.id,'PATCH',payload(sheet,{note}))));assert.deepEqual(responses.map(r=>r.res.status).sort(),[200,409]);const current=await send('/api/accounting/sheets/'+sheet.id);assert(['Birinci','İkinci'].includes(current.note));const history=await send('/api/accounting/sheets/'+sheet.id+'/history');assert.equal(history.items.filter(r=>r.details.next && ['Birinci','İkinci'].includes(r.details.next.note)).length,1);
 const revised=await send(endpoint('invoices'),'POST',{...quote,title:'Yeni kapsam',invoice_number:quote.invoice_number+'-V2',original_invoice:quote.id,sourceId:quote.id,expectedUpdated:quote.updated,version:2,version_note:'Kapsam'});const newer=await send('/api/accounting/sheets','POST',{invoice_id:revised.id,expectedUpdated:revised.updated});assert.notEqual(newer.id,sheet.id);assert.equal(newer.lines[0].purchase_unit,60);assert.equal((await send('/api/accounting/sheets/'+sheet.id)).lines[0].purchase_unit,null);assert.equal((await send('/api/accounting/sheets/'+sheet.id)).latest_quote.id,revised.id);
});
test('decimal cost calculations round currency lines and preserve known zeroes',()=>{
 const line={id:'a',purchase_quantity:3,sale_quantity:3,purchase_unit:0.1,sale_unit:0.3,purchase_currency:'TRY',sale_currency:'TRY',purchase_vat_rate:20,sale_vat_rate:20};const settings={base_currency:'TRY',basis:'net',sale_vat_mode:'excluded',fx_rates:{TRY:1},lines:[line]};assert.deepEqual([calculateSheet(settings).cost,calculateSheet(settings).sale,calculateSheet(settings).profit],[0.3,0.9,0.6]);
 assert.equal(calculateSheet({...settings,lines:[{...line,purchase_unit:null}]}).profit,null);assert.equal(calculateSheet({...settings,lines:[{...line,purchase_unit:0}]}).profit,0.9);assert.equal(calculateSheet({...settings,lines:[{...line,purchase_quantity:0,purchase_unit:null}]}).profit,0.9);
 assert.equal(calculateSheet({...settings,sale_vat_mode:'included',lines:[{...line,sale_vat_rate:null}]}).sale,null);
});


test('historical quote sheets remain discoverable after family trash and dates reject inverted ranges',async()=>{
 const current=await send(endpoint('invoices',quote.id));
 assert((await send('/api/accounting/references?invoice='+quote.id)).quotes.some(q=>q.id===quote.id));
 await DB.prepare("UPDATE invoices SET deleted_at='2026-12-30T00:00:00Z' WHERE id=? OR original_invoice=?").bind(quote.id,quote.id).run();
 const refs=await send('/api/accounting/references');assert(refs.quotes.some(q=>q.id===quote.id && q.sheet_id===sheet.id && q.deleted_at));
 assert.equal((await send('/api/accounting/sheets/'+sheet.id)).invoice_number,current.invoice_number);
 await send('/api/accounting/ledger?from=2027-01-02&to=2027-01-01','GET',undefined,400);
});
test('reporting bounds retain exact amounts and explicitly withhold excessive totals',()=>{
 const line={id:'a',purchase_quantity:1e6,sale_quantity:1,purchase_unit:1e9,sale_unit:1,purchase_currency:'TRY',sale_currency:'TRY'};
 const input={base_currency:'TRY',basis:'net',sale_vat_mode:'excluded',fx_rates:{TRY:1},lines:[line]};
 const large=calculateSheet(input);assert.equal(large.cost,null);assert.equal(large.profit,null);assert(large.rows[0].problems.some(p=>p.includes('sınırını')));
 const total=calculateSheet({...input,lines:[{...line,purchase_unit:600000},{...line,id:'b',purchase_unit:600000}]});assert.equal(total.cost,null);assert.equal(total.overflow,true);
});
