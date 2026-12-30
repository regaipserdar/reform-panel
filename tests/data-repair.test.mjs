import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';

test('legacy repair corrects only unambiguous versions and epoch dates, preserving identity and audit', () => {
  const db = new DatabaseSync(':memory:');
  try {
    for (const file of readdirSync('migrations').filter((name) => name.endsWith('.sql') && name < '0006').sort()) db.exec(readFileSync('migrations/' + file,'utf8'));
    db.exec(`INSERT INTO invoices (id,invoice_number,version,original_invoice) VALUES
      ('root','ORIGINAL',1,''),('child','KEEP-NUMBER',1,'root'),
      ('ambiguous','AMBIGUOUS',1,''),('a','A',1,'ambiguous'),('b','B',1,'ambiguous'),
      ('chain','CHAIN',1,''),('c1','KEEP-1',1,'chain'),('c2','KEEP-2',2,'chain'),('c3','KEEP-3',3,'chain');
      INSERT INTO events (id,start_date,end_date) VALUES
      ('broken','2026-02-27 23:00:00.000Z','1970-01-01 00:00:00.000Z'),
      ('valid','2026-02-27 23:00:00.000Z','2026-02-28 01:00:00.000Z');`);
    const repair=readFileSync('migrations/0006_legacy_consistency.sql','utf8');
    db.exec(repair);
    const child=db.prepare("SELECT * FROM invoices WHERE id='child'").get();
    assert.equal(child.version,2); assert.equal(child.invoice_number,'KEEP-NUMBER');
    assert.equal(child.original_invoice,'root'); assert.equal(child.created,'');
    assert.equal(JSON.parse(child.version_history).at(-1).user,'migration:0006');
    assert.equal(db.prepare("SELECT version FROM invoices WHERE id='a'").get().version,1);
    assert.equal(db.prepare("SELECT end_date FROM events WHERE id='broken'").get().end_date,'2026-02-27 23:00:00.000Z');
    assert.equal(db.prepare("SELECT end_date FROM events WHERE id='valid'").get().end_date,'2026-02-28 01:00:00.000Z');
    assert.equal(db.prepare('SELECT count(*) AS n FROM audit_log').get().n,2);
    const chainRepair=readFileSync('migrations/0007_legacy_version_chains.sql','utf8');
    db.exec(chainRepair);
    assert.deepEqual(db.prepare("SELECT version FROM invoices WHERE original_invoice='chain' ORDER BY version").all().map((r)=>r.version),[2,3,4]);
    assert.equal(db.prepare("SELECT invoice_number FROM invoices WHERE id='c2'").get().invoice_number,'KEEP-2');
    assert.equal(db.prepare("SELECT version FROM invoices WHERE id='a'").get().version,1);
    assert.equal(db.prepare('SELECT count(*) AS n FROM audit_log').get().n,5);
    db.exec(chainRepair);
    assert.equal(db.prepare('SELECT count(*) AS n FROM audit_log').get().n,5);
    db.exec(repair);
    assert.equal(db.prepare('SELECT count(*) AS n FROM audit_log').get().n,5);
  } finally { db.close(); }
});
