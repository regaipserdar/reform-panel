import {check,json,readBody,record} from './common.js';
import {audit} from './audit.js';
import {accessModules,can,isAdmin,validatePermissions} from '../FrontEnd/src/domain/access.mjs';

export async function withAccess(db,row){
  const user=record('users',row);
  const role=await db.prepare('SELECT name,permissions,is_archived,updated FROM roles WHERE id=?').bind(user.role).first();
  user.roleName=role?.name || 'Kısıtlı kullanıcı';
  user.permissions=isAdmin(user)?Object.fromEntries(accessModules.map(item=>[item.id,'write'])):role && !role.is_archived?JSON.parse(role.permissions):{};
  user.accessVersion=role?.updated || '';
  return user;
}
export function requireAccess(user,module,action='read'){check(can(user,module,action),403,action==='write'?'Bu modülde düzenleme yetkiniz yok.':'Bu bölümü görüntüleme yetkiniz yok.');}
const viewRole=row=>({...row,permissions:JSON.parse(row.permissions),is_system:!!row.is_system,is_archived:!!row.is_archived});
export async function roles(req,db,user,id){
  check(isAdmin(user),403,'Bu işlem yalnızca yöneticiler içindir.');
  if(req.method==='GET' && !id){
    const {results}=await db.prepare("SELECT r.*, (SELECT count(*) FROM users u WHERE u.role=r.id) AS user_count FROM roles r WHERE r.id IN ('admin','operator','viewer') ORDER BY CASE r.id WHEN 'admin' THEN 0 WHEN 'operator' THEN 1 ELSE 2 END").all();
    return json({items:results.map(viewRole)});
  }
  check(id && req.method==='PATCH',405);
  check(['operator','viewer'].includes(id),409,'Yönetici rolü sabittir; yalnızca operasyon ve salt okunur modül yetkileri düzenlenebilir.');
  const input=await readBody(req);
  check(Object.keys(input).every(key=>['permissions','expectedUpdated'].includes(key)),400,'Rol adları ve listesi sabittir.');
  const old=await db.prepare('SELECT * FROM roles WHERE id=?').bind(id).first();check(old,404,'Rol bulunamadı.');
  check(input.expectedUpdated===old.updated,409,'Rol başka bir işlemle değişmiş. Listeyi yenileyin.');
  let permissions;
  try{permissions=validatePermissions(input.permissions);}catch(e){check(false,400,e.message);}
  check(id!=='viewer' || Object.values(permissions).every(level=>level!=='write'),400,'Salt okunur rolüne düzenleme yetkisi verilemez.');
  const stamp=new Date(Math.max(Date.now(),Date.parse(old.updated || 0)+1 || 0)).toISOString();
  const [changed]=await db.batch([
    db.prepare("UPDATE roles SET permissions=?,updated=? WHERE id=? AND updated=? AND EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin') RETURNING *").bind(JSON.stringify(permissions),stamp,id,old.updated,user.id),
    audit(db,user,'role.update',id,id,{previous:JSON.parse(old.permissions),next:permissions},true),
  ]);
  check(changed.results.length,409,'Rol veya yetkiniz değişmiş. Listeyi yenileyin.');
  return json(viewRole(changed.results[0]));
}
export async function assignRole(req,db,admin,id){
  check(isAdmin(admin),403);check(req.method==='PATCH',405);
  check(id!==admin.id,409,'Kendi rolünüzü değiştiremezsiniz. Başka bir yönetici işlem yapmalı.');
  const input=await readBody(req);
  const old=await db.prepare('SELECT id,role,updated FROM users WHERE id=?').bind(id).first();check(old,404,'Kullanıcı bulunamadı.');
  check(input.expectedUpdated===old.updated,409,'Kullanıcı değişmiş. Listeyi yenileyin.');
  check(['admin','operator','viewer'].includes(input.role),400,'Rol seçin.');
  const role=await db.prepare('SELECT id FROM roles WHERE id=? AND is_archived=0').bind(input.role).first();check(role,400,'Aktif bir rol seçin.');
  const stamp=new Date(Math.max(Date.now(),Date.parse(old.updated || 0)+1 || 0)).toISOString();
  const [changed]=await db.batch([
    db.prepare("UPDATE users SET role=?,updated=? WHERE id=? AND updated=? AND EXISTS(SELECT 1 FROM roles WHERE id=? AND is_archived=0) AND EXISTS(SELECT 1 FROM users actor WHERE actor.id=? AND actor.role='admin') AND (role<>'admin' OR ?='admin' OR (SELECT count(*) FROM users WHERE role='admin')>1) RETURNING id,name,username,email,role,updated,mustChangePassword,created")
      .bind(role.id,stamp,id,old.updated,role.id,admin.id,role.id),
    audit(db,admin,'user.role',id,id,{previous:old.role,next:role.id},true),
  ]);
  check(changed.results.length,409,'Kullanıcı veya rol değişmiş. Son yöneticinin yetkisi kaldırılamaz.');
  return json(changed.results[0]);
}
