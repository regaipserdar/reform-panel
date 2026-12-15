import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const target = resolve(root, '.wrangler/publish.json');
const fromTarget = path => relative(dirname(target), resolve(root, path)).replaceAll('\\', '/');
const { CLOUDFLARE_ACCOUNT_ID: account, REFORM_D1_ID: database } = process.env;
if (!/^[a-f0-9]{32}$/i.test(account ?? '') ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(database ?? '') ||
    database.startsWith('00000000-0000-0000-0000-')) {
  throw Error('CLOUDFLARE_ACCOUNT_ID ve REFORM_D1_ID değerlerini kontrol edin.');
}

const config = JSON.parse(readFileSync(resolve(root, 'wrangler.jsonc'), 'utf8'));
delete config.$schema;
config.account_id = account;
config.main = fromTarget(config.main);
config.assets.directory = fromTarget(config.assets.directory);
config.d1_databases[0].database_id = database;
config.d1_databases[0].migrations_dir = fromTarget('migrations');
config.workers_dev = true;
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
console.log('Yayın yapılandırması .wrangler/publish.json dosyasına yazıldı.');
