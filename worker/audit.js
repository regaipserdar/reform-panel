export function audit(db, user, action, entity, root, details = {}, conditional = false, auditId = crypto.randomUUID()) {
  return db.prepare('INSERT INTO audit_log (id,actor_id,action,entity_id,root_id,details,created) SELECT ?,?,?,?,?,?,?' +
    (conditional ? ' WHERE changes()>0' : ''))
    .bind(auditId, user.id, action, entity, root, JSON.stringify({actorName:user.name || user.username || user.id,...details}), new Date().toISOString());
}
