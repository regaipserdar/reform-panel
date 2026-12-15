import { createTestHarness } from 'wrangler';
import { readFileSync, readdirSync } from 'node:fs';
import { hash } from 'bcryptjs';

// Wrangler creates an isolated, disposable D1 + R2 for each test harness.
export async function fixture(password) {
  const app = createTestHarness({ workers: [{ configPath: './wrangler.jsonc' }] });
  try {
    const { url } = await app.listen();
    const { DB, FILES } = await app.getWorker().getEnv();
    for (const file of readdirSync('migrations')
      .filter((x) => x.endsWith('.sql'))
      .sort()) {
      const statements = readFileSync('migrations/' + file, 'utf8')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      await DB.batch(statements.map((s) => DB.prepare(s)));
    }
    const digest = (await hash(password, 10)).replace('$2b$', '$2a$');
    for (const role of ['admin', 'viewer']) {
      await DB.prepare('INSERT INTO users (id,name,email,username,password,role) VALUES (?,?,?,?,?,?)')
        .bind(role, role, role + '@example.test', role, digest, role)
        .run();
    }
    return { app, url, DB, FILES };
  } catch (e) {
    await app.close();
    throw e;
  }
}
