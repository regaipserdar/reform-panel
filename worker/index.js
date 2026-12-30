import {accounting} from './accounting.js';
import {activityLog} from './activity.js';
import {purchaseHistory,createPurchase,voidPurchase} from './purchases.js';
import {listOrders,orderDetails,assignees,invoiceOrder,updateOrder,orderHistory,listEvidence,uploadEvidence,editEvidence,evidenceFile} from './workOrders.js';
import { schema } from './schema.js';
import { HttpError, check, json } from './common.js';
import { login, logout, session, profile, listUsers, createUser, firstPassword, adminSessions, revokeSessions, resetPassword } from './auth.js';
import { loginConfig } from './turnstile.js';
import { invoiceLifecycle, invoiceAudit, rollbackRequest } from './invoices.js';
import { readRecords } from './query.js';
import { download, writeRecord } from './write.js';
import { currency, currencyTable } from './rates.js';
import { adjustStock, listMovements } from './inventory.js';
import { maintenanceHistory } from './vehicles.js';
import { planningHistory } from './planning.js';
import { readNotePolicy } from './quoteNotes.js';
import {requireAccess,roles,assignRole} from './access.js';
import {canReadCollection,canWriteCollection,isAdmin} from '../FrontEnd/src/domain/access.mjs';

async function route(req, env) {
  const { pathname: path, searchParams } = new URL(req.url);
  const method = req.method;
  const db = env.DB;
  check(path.startsWith('/api/'), 404);
  if (method !== 'GET') check(req.headers.get('X-Reform-Request') === '1', 403);
  if (method === 'GET' && path === '/api/health') {
    await db.prepare('SELECT id FROM users LIMIT 1').first();
    await env.FILES.list({ limit: 1 });
    return json({ code: 200, message: 'Sistem çevrimiçi.' });
  }
  if (method === 'GET' && path === '/api/login-config') return json(loginConfig(req, env));
  if (method === 'POST' && path === '/api/collections/users/auth-with-password') return login(req, db, env);
  if (method === 'POST' && path === '/api/logout') return logout(req, db);
  const user = await session(req, db);
  if (method === 'GET' && path === '/api/session') return json({ user });
  check(user, 401, 'Lütfen giriş yapın.');
  if (method === 'POST' && path === '/api/first-password') return firstPassword(req, db, user);
  check(!user.mustChangePassword, 403, 'Devam etmek için geçici şifrenizi değiştirin.');
  const self = path === '/api/collections/users/records/' + user.id;
  if (self && method === 'GET') return json(user);
  if (self && method === 'PATCH') return profile(req, db, user);
  if(path.startsWith('/api/collections/users/records/'))requireAccess(user,'admin');
  if(path==='/api/quote-notes'){requireAccess(user,'invoices');check(method==='GET',405);return readNotePolicy(db);}
  const rolePath=path.match(/^\/api\/admin\/roles(?:\/([\w-]+))?$/);
  if(rolePath)return roles(req,db,user,rolePath[1]);
  const assignment=path.match(/^\/api\/admin\/users\/([\w-]+)\/role$/);
  if(assignment)return assignRole(req,db,user,assignment[1]);
  if(path.startsWith('/api/admin/'))requireAccess(user,'admin');
  if(path==='/api/admin/activity'){check(method==='GET',405);return activityLog(db,searchParams);}
  const purchase=path.match(/^\/api\/admin\/products\/([\w-]+)\/(purchases|prices)(?:\/([\w-]+)\/void)?$/);
  if(purchase){const [,id,kind,purchaseId]=purchase;if(purchaseId){check(kind==='purchases' && method==='POST',405);return voidPurchase(req,db,user,id,purchaseId);}if(method==='GET')return purchaseHistory(db,id,searchParams,kind==='prices');check(kind==='purchases' && method==='POST',405);return createPurchase(req,db,user,id);}
  if(path.startsWith('/api/accounting/'))return accounting(req,db,user,path.slice('/api/accounting/'.length),searchParams);
  if(path==='/api/work-orders'){check(method==='GET',405);return listOrders(db,user,searchParams);}
  if(path==='/api/work-orders/assignees'){check(method==='GET',405);return assignees(db,user);}
  const invoiceJob=path.match(/^\/api\/invoices\/([\w-]+)\/work-order$/);
  if(invoiceJob){check(['GET','POST'].includes(method),405);return invoiceOrder(req,db,user,invoiceJob[1]);}
  const job=path.match(/^\/api\/work-orders\/([\w-]+)(?:\/(history|evidence)(?:\/([\w-]+)(?:\/(file))?)?)?$/);
  if(job){
    const [,id,section,fileId,downloadFile]=job;
    if(downloadFile){check(section==='evidence' && method==='GET',405);return evidenceFile(env,user,id,fileId);}
    if(fileId){check(section==='evidence' && method==='PATCH',405);return editEvidence(req,db,user,id,fileId);}
    if(section==='history'){check(method==='GET',405);return orderHistory(db,user,id,searchParams);}
    if(section==='evidence'){
      if(method==='GET')return listEvidence(db,user,id);
      check(method==='POST',405);return uploadEvidence(req,env,user,id);
    }
    if(method==='GET')return orderDetails(db,user,id);
    check(method==='PATCH',405);return updateOrder(req,db,user,id);
  }
  const planning = path.match(/^\/api\/calendar\/(events|vehicle_maintenance)\/([\w-]+)\/history$/);
  if (planning) { requireAccess(user,planning[1]==='events'?'calendar':'vehicles');check(method === 'GET',405); return planningHistory(db,planning[1],planning[2],searchParams); }
  const maintenance = path.match(/^\/api\/vehicle-maintenance\/([\w-]+)\/history$/);
  if (maintenance) {
    requireAccess(user,'vehicles');
    check(method === 'GET', 405);
    return maintenanceHistory(db, maintenance[1], searchParams);
  }
  if (path === '/api/inventory/movements' && method === 'GET') {requireAccess(user,'products');return listMovements(db, null, searchParams);}
  const stock = path.match(/^\/api\/inventory\/([\w-]+)\/movements$/);
  if (stock) {
    requireAccess(user,'products',method==='GET'?'read':'write');
    if (method === 'GET') return listMovements(db, stock[1], searchParams);
    if (method === 'POST') return adjustStock(req, db, user, stock[1]);
    check(false, 405);
  }
  if (path === '/api/admin/sessions' && method === 'GET') return adminSessions(req, db);
  const sessionId = path.match(/^\/api\/admin\/sessions\/([\w-]+)$/);
  if (sessionId && method === 'DELETE') return revokeSessions(db, user, sessionId[1]);
  const account = path.match(/^\/api\/admin\/users\/([\w-]+)\/(password|sessions)$/);
  if (account?.[2] === 'password' && method === 'POST') return resetPassword(req, db, user, account[1]);
  if (account?.[2] === 'sessions' && method === 'DELETE') return revokeSessions(db, user, account[1], true);
  const quote = path.match(/^\/api\/invoices\/([\w-]+)\/(archive|unarchive|trash|restore|rollback|audit)$/);
  if (quote) {
    requireAccess(user,quote[2]==='audit' || quote[2]==='rollback'?'invoices':'admin',method==='GET'?'read':'write');
    if (method === 'GET' && quote[2] === 'audit') return invoiceAudit(db, quote[1]);
    check(method === 'POST' && quote[2] !== 'audit', 405);
    if (quote[2] === 'rollback') return writeRecord(await rollbackRequest(req, db, quote[1]), env, 'invoices', null, user, quote[1]);
    return invoiceLifecycle(req, db, user, quote[1], quote[2]);
  }
  if (path === '/api/collections/users/records') {
    requireAccess(user,'admin');
    if (method === 'GET') return listUsers(db);
    if (method === 'POST') return createUser(req, db, user);
    check(false, 405);
  }
  const file = path.match(/^\/api\/files\/([\w-]+)\/([\w-]+)\/([^/]+)$/);
  if (file && method === 'GET') return download(env, user, file[1], file[2], decodeURIComponent(file[3]));
  if (method === 'GET' && path === '/api/custom/tcmb/rates') {requireAccess(user,'invoices');return currencyTable();}
  const rate = path.match(/^\/api\/custom\/tcmb\/currency\/([a-zA-Z]{3})$/);
  if (rate && method === 'GET') {requireAccess(user,'invoices');return currency(rate[1], searchParams.get('full') === 'true');}
  const match = path.match(/^\/api\/collections\/(\w+)\/records(?:\/([\w-]+))?$/);
  check(match && match[1] !== 'users' && Object.hasOwn(schema, match[1]), 404, 'Adres bulunamadı');
  const [, table, id] = match;
  check(method==='GET'?canReadCollection(user,table):canWriteCollection(user,table),403,'Bu işlem için modül yetkiniz yok.');
  if(table==='invoices' && (method==='DELETE' || searchParams.get('scope')==='trash'))check(isAdmin(user),403,'Bu işlem yalnızca yöneticiler içindir.');
  if (method === 'GET') return json(await readRecords(db, table, id, searchParams,user));
  check(id ? ['PATCH', 'DELETE'].includes(method) : method === 'POST', 405);
  return writeRecord(req, env, table, id, user);
}

export default {
  async fetch(req, env) {
    try {
      return await route(req, env);
    } catch (e) {
      const code =
        e instanceof HttpError
          ? e.code
          : e instanceof URIError
            ? 400
            : e.message?.includes('UNIQUE constraint')
              ? 409
              : 500;
      const message =
        e instanceof HttpError ? e.message : code === 409 ? 'Bu değer zaten kayıtlı.' : 'İstek işlenemedi.';
      return Response.json({ code, message }, { status: code, headers: { 'Cache-Control': 'no-store' } });
    }
  },
};
