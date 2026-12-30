export const workStatuses=['Planlama bekliyor','Planlandı','Devam Ediyor','Bekliyor','Tamamlandı','İptal Edildi'];
export const workPriorities=['Normal','Yüksek','Acil'];
export const evidenceLimit=15*1024*1024;
export const evidenceAccept='image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf';
export function workOrderEvent(row){return {id:'work:'+row.id,title:row.title,start:row.start_at || null,end:row.end_at || null,editable:false,extendedProps:{work_order_id:row.id,record:row,status:row.status,event_type:['İş emri'],location:row.customer_address,description:row.description,searchText:[row.customer_name,row.invoice_number,row.contact_name,...(row.assignees || []).map(user=>user.name)].join(' ')}};}
export async function listWorkOrders(pb,query={}){
 const items=[];for(let page=1;;page++){const params=new URLSearchParams({...query,page,perPage:200});const result=await pb.send('/api/work-orders?'+params);items.push(...result.items);if(page>=result.totalPages)return items;}
}
export const localInput=value=>{if(!value)return '';const d=new Date(value);return Number.isFinite(d.getTime())?new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16):'';};
export const workDate=value=>value?new Date(value).toLocaleString('tr-TR',{dateStyle:'medium',timeStyle:'short'}):'Tarih bekliyor';
