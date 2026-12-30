export const accessModules = [
  {id:'invoices',label:'Teklifler',group:'Satış ve müşteriler'},
  {id:'customers',label:'Müşteriler',group:'Satış ve müşteriler'},
  {id:'jobs',label:'İş emirleri ve belgeler',group:'Operasyon'},
  {id:'calendar',label:'Takvim ve Kanban',group:'Operasyon'},
  {id:'vehicles',label:'Araç ve bakım',group:'Operasyon'},
  {id:'products',label:'Ürünler ve envanter',group:'Stok ve tedarik'},
  {id:'suppliers',label:'Tedarikçiler',group:'Stok ve tedarik'},
  {id:'personnel',label:'Çalışanlar',group:'Organizasyon'},
];
export const accessLevels=[{value:'none',label:'Kapalı'},{value:'read',label:'Görüntüle'},{value:'write',label:'Düzenle'}];
export const isAdmin=user=>user?.role==='admin';
export function can(user,module,action='read'){
  if(!user)return false;
  if(isAdmin(user))return true;
  if(module==='admin')return false;
  if(module==='dashboard')return accessModules.some(item=>can(user,item.id));
  const level=user.permissions?.[module];
  return action==='write'?level==='write':['read','write'].includes(level);
}
export const collectionModule={invoices:'invoices',customers:'customers',events:'calendar',services:'calendar',vehicles:'vehicles',vehicle_maintenance:'vehicles',products:'products',supplier:'suppliers',personel:'personnel'};
export function canReadCollection(user,table){
  if(isAdmin(user))return true;
  if(['category','product_templates'].includes(table))return can(user,'products');
  if(table==='exchange_rates')return can(user,'invoices');
  return can(user,collectionModule[table]);
}
export function canWriteCollection(user,table){return isAdmin(user) || can(user,collectionModule[table],'write');}
export function validatePermissions(input){
  if(!input || typeof input!=='object' || Array.isArray(input))throw Error('Modül yetkileri geçersiz.');
  if(Object.keys(input).some(key=>!accessModules.some(item=>item.id===key)))throw Error('Tanımsız yetki alanı.');
  const result={};
  for(const item of accessModules){const level=input[item.id] ?? 'none';if(!accessLevels.some(option=>option.value===level))throw Error('Geçersiz yetki seviyesi.');result[item.id]=level;}
  return result;
}
export const navigationGroups=[
  {id:'home',label:'Çalışma alanı',items:[['dashboard','Genel bakış','layout-grid','/reform-dashboard','dashboard']]},
  {id:'sales',label:'Satış ve müşteriler',items:[['invoices','Teklifler','file-list-3','/reform-invoices/list','invoices'],['customers','Müşteriler','group','/reform-customers/list','customers']]},
  {id:'operations',label:'Operasyon',items:[['work-orders','İş emirleri','briefcase-4','/reform-work-orders','jobs'],['calendar','Takvim ve Kanban','calendar-2','/reform-calendar','calendar'],['vehicles','Araç ve bakım','car','/reform-vehicles','vehicles']]},
  {id:'stock',label:'Stok ve tedarik',items:[['products','Ürünler','archive','/reform-products/list','products'],['inventory','Envanter','stack','/reform-inventory','products'],['suppliers','Tedarikçiler','truck','/reform-suppliers/list','suppliers']]},
  {id:'people',label:'Organizasyon',items:[['personel','Çalışanlar','contacts','/reform-personel','personnel']]},
  {id:'admin',label:'Sistem yönetimi',items:[['accounting','Muhasebe','exchange-dollar','/reform-accounting','admin'],['activity','İşlem geçmişi','history','/reform-activity','admin'],['categories','Kategoriler ve şablonlar','price-tag-3','/reform-categories','admin'],['quote-notes','Teklif notları','sticky-note','/reform-quote-notes','admin'],['users','Kullanıcılar','user-settings','/reform-users','admin'],['roles','Roller ve yetkiler','shield-user','/reform-roles','admin'],['sessions','Oturumlar','computer','/reform-sessions','admin']]},
];
export const visibleNavigation=user=>navigationGroups.map(group=>({...group,items:group.items.filter(item=>can(user,item[4]))})).filter(group=>group.items.length);
export function routeAccess(path){
  path=path.toLowerCase();
  if(path==='/reform-profile')return {module:'profile'};
  if(path.startsWith('/reform-services/'))return {module:'calendar'};
  const item=navigationGroups.flatMap(group=>group.items).find(item=>path==='/reform-'+item[0] || path.startsWith('/reform-'+item[0]+'/'));
  if(!item)return {module:'admin'};
  const create=/\/(?:add|detail)$/.test(path) && ['products','customers','invoices','suppliers'].includes(item[0]);
  return {module:item[4],action:create?'write':'read'};
}
export const homePath=user=>can(user,'dashboard')?'/reform-dashboard':'/reform-profile';

export const mayRead=(pb,module)=>can(pb.authStore?.model,module);
export const mayWrite=(pb,module)=>can(pb.authStore?.model,module,'write');
export function optionalList(pb,table,options={}){return canReadCollection(pb.authStore?.model,table)?pb.collection(table).getFullList(options):Promise.resolve([]);}
