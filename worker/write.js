import {workOrderStatements} from './workOrderCreation.js';
import { schema } from './schema.js';
import { check, json, readBody, record } from './common.js';
import { audit } from './audit.js';
import { invoiceFamily, invoiceLifecycle } from './invoices.js';
import { maintenanceCost } from '../FrontEnd/src/domain/operations.mjs';
import { movementStatement } from './inventory.js';
import { validateVehicleFields } from '../FrontEnd/src/domain/vehicles.mjs';
import { planningFields, validatePlanning } from '../FrontEnd/src/domain/planning.mjs';
import { validateCategory, prepareProductCatalog, advanceCode, productAudit, normalizeTemplate } from './catalog.js';
import { normalizeNoteTemplate, prepareInvoiceNotes } from './quoteNotes.js';
import {canReadCollection} from '../FrontEnd/src/domain/access.mjs';
import {priceChanged,priceHistoryStatement} from './purchases.js';

function arrayValue(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value.startsWith('[')) {
    try {
      return JSON.parse(value);
    } catch {
      check(false);
    }
  }
  return [value];
}

async function normalize(db, f, input) {
  if (f.type === 'json') {
    if (input == null || input === '') return null;
    if (typeof input === 'string') {
      try {
        input = JSON.parse(input);
      } catch {
        check(false);
      }
    }
    return JSON.stringify(input);
  }
  if (f.type === 'number') {
    const n = Number(input);
    check(Number.isFinite(n));
    return n;
  }
  if (f.type === 'bool') return [true, 'true', 1, '1'].includes(input) ? 1 : 0;
  if (f.type === 'relation' || f.type === 'select') {
    const list = [...new Set(arrayValue(input))];
    check((f.many || list.length <= 1) && list.every((v) => typeof v === 'string'));
    if (f.type === 'select')
      check(
        list.every((v) => f.values.includes(v)),
        400,
        'Seçenek geçersiz',
      );
    else if (list.length) {
      const row = await db
        .prepare('SELECT count(*) n FROM ' + f.target + ' WHERE id IN (SELECT value FROM json_each(?))')
        .bind(JSON.stringify(list))
        .first();
      check(row.n === list.length, 400, 'İlişkili kayıt bulunamadı');
    }
    return f.many ? JSON.stringify(list) : list[0] || '';
  }
  check(input == null || typeof input === 'string' || typeof input === 'number');
  if (f.type === 'date' && input) check(Number.isFinite(Date.parse(input)), 400, 'Tarih geçersiz');
  return String(input ?? '');
}

function fileNames(table, item) {
  return Object.entries(schema[table].fields)
    .filter(([, f]) => f.type === 'file')
    .flatMap(([k]) => arrayValue(item[k]));
}

function prepareFiles(data, field, f, previous, uploads) {
  const prior = arrayValue(previous);
  let names = [];
  if (!(field in data)) names = prior;
  for (const entry of [...arrayValue(data[field]), ...arrayValue(data[field + '+'])]) {
    if (typeof entry === 'string') {
      check(prior.includes(entry));
      names.push(entry);
    } else {
      check(
        entry instanceof File && entry.size > 0 && entry.size <= (f.size || 10 * 1024 * 1024),
        400,
        'Dosya boyutu geçersiz',
      );
      const name = crypto.randomUUID() + '_' + entry.name.replace(/[^\w.-]/g, '_').slice(-120);
      uploads.set(name, entry);
      names.push(name);
    }
  }
  names = [...new Set(names)].filter((name) => !arrayValue(data[field + '-']).includes(name));
  check(names.length <= f.limit);
  return f.many ? JSON.stringify(names) : names[0] || '';
}

function deleteStatements(db, table, row) {
  // Detach references and delete the record in one atomic D1 batch.
  const statements = [];
  for (const [source, model] of Object.entries(schema)) {
    for (const [k, f] of Object.entries(model.fields)) {
      if (f.target !== table) continue;
      const sql = f.many
        ? 'UPDATE ' +
          source +
          ' SET ' +
          k +
          '=(SELECT json_group_array(value) FROM json_each(' +
          k +
          ') WHERE value<>?1) WHERE EXISTS(SELECT 1 FROM json_each(' +
          k +
          ') WHERE value=?1)'
        : 'UPDATE ' + source + ' SET ' + k + "='' WHERE " + k + '=?1';
      statements.push(db.prepare(sql).bind(row.id));
    }
  }
  statements.push(db.prepare('DELETE FROM ' + table + ' WHERE id=?').bind(row.id));
  return statements;
}

export async function writeRecord(req, { DB, FILES }, table, id, user, restoredFrom = null) {
  const model = schema[table];
  const old =
    id &&
    (await DB.prepare('SELECT * FROM ' + table + ' WHERE id=?')
      .bind(id)
      .first());
  check(!id || old, 404, 'Kayıt bulunamadı');
  id ||= crypto.randomUUID().replaceAll('-', '').slice(0, 15);
  const previous = old ? record(table, old) : {};
  const prefix = model.id + '/' + id + '/';
  const remove = async (names) => {
    if (names.length) await FILES.delete(names.map((n) => prefix + n));
  };
  if (req.method === 'DELETE') {
    if(table==='products')check(!await DB.prepare('SELECT 1 FROM product_purchases WHERE product_id=? LIMIT 1').bind(id).first(),409,'Alış geçmişi olan ürün silinemez; geçmiş korunmalıdır.');
    check(table!=='quote_note_templates',409,'Notu silinenlere taşıyarak kaldırın.');
    if (table === 'category') {
      const used=await DB.prepare('SELECT 1 FROM category_prefixes WHERE category_id=? UNION ALL SELECT 1 FROM product_templates WHERE category=? LIMIT 1').bind(id,id).first();
      check(!old.code_prefix && !old.catalog_key && !used,409,'Önek veya şablon geçmişi olan kategoriyi silmek yerine arşivleyin.');
    }
    check(table!=='product_templates',409,'Şablonu silmek yerine arşivleyin.');
    if (table === 'invoices') return invoiceLifecycle(req, DB, user, id, 'trash');
    if (table === 'events') check(old.payment_mode === 'none',409,'Ödeme takibi olan etkinlik silinemez. İptal ederek geçmişi koruyun.');
    check(table !== 'vehicle_maintenance', 409, 'Bakım geçmişi silinemez. İşi iptal ederek nedenini kaydedin.');
    if (table === 'vehicles') {
      const related = await DB.prepare('SELECT id FROM vehicle_maintenance WHERE vehicle=? LIMIT 1').bind(id).first();
      check(!related, 409, 'Bakım kaydı olan araç silinemez.');
    }
    await DB.batch([...deleteStatements(DB, table, old),audit(DB,user,table+'.delete',id,id,{title:old.product_name || old.supplier_name || old.title || old.name || id,changes:Object.entries(previous).filter(([key])=>model.fields[key] && !['password','token','digest'].includes(key)).map(([field,value])=>({field,previousValue:value,newValue:null}))},true)]);
    await remove(fileNames(table, previous));
    return new Response(null, { status: 204 });
  }
  const input = await readBody(req);
  if(table==='quote_note_templates' && old)check(input.expectedUpdated===old.updated,409,'Not başka bir işlemle değişmiş. Güncel kaydı yeniden açın.');
  if (['products','category'].includes(table) && old && 'expectedUpdated' in input)
    check(input.expectedUpdated === old.updated, 409, 'Ürün değişmiş. Listeyi yenileyin.');
  if (table==='product_templates' && old)check(input.expectedUpdated===old.updated,409,'Şablon başka bir işlemle değişmiş. Güncel kaydı yeniden açın.');
  if (['events','vehicles', 'vehicle_maintenance'].includes(table) && old && 'expectedUpdated' in input)
    check(input.expectedUpdated === old.updated, 409, 'Kayıt başka bir işlemle değişmiş. Pencereyi kapatıp listeyi yenileyin.');
  if (['events','vehicle_maintenance'].includes(table) && old && planningFields.some((key) => key in input))
    check(input.expectedUpdated === old.updated,409,'Kayıt değişmiş. Pencereyi kapatıp güncel kaydı yeniden açın.');
  // Only the rollback route can designate a restore source in the audit history.
  delete input.restoredFrom;
  if (restoredFrom) input.restoredFrom = restoredFrom;
  if (table === 'invoices' && old) {
    check(!old.archived && !old.deleted_at, 409, 'Önce teklifi arşivden veya çöp kutusundan çıkarın.');
    const { rows } = await invoiceFamily(DB, id);
    check(rows[0].id === id, 409, 'Eski sürüm düzenlenemez. Yeni sürüm veya geri dönüş oluşturun.');
    check(input.expectedUpdated === old.updated, 409, 'Teklif değişmiş. Kaydetmeden önce yeniden açın.');
    for (const key of ['invoice_number', 'original_invoice', 'version', 'status']) {
      check(!(key in input) || input[key] === old[key], 409, 'Bu değişiklik için yeni bir sürüm oluşturun.');
    }
  }
  const fields = {};
  const uploads = new Map();
  for (const [key, f] of Object.entries(model.fields)) {
    if (f.readonly || (table === 'invoices' && key === 'version_history')) continue;
    if (f.type === 'file') {
      if ([key, key + '+', key + '-'].some((k) => Object.hasOwn(input, k))) {
        fields[key] = prepareFiles(input, key, f, previous[key], uploads);
      }
    } else if (Object.hasOwn(input, key)) {
      fields[key] = await normalize(DB, f, input[key]);
    }
    if (f.required) {
      const val = Object.hasOwn(fields, key) ? fields[key] : old?.[key];
      check(val != null && val !== '' && val !== 'null', 400, 'Zorunlu alan: ' + key);
    }
  }
  if (table === 'category') validateCategory(fields,old);
  if (table === 'quote_note_templates') normalizeNoteTemplate(fields,old);
  const notePolicyRevision=table==='invoices'?await prepareInvoiceNotes(DB,fields,old,input):null;
  if (table === 'product_templates') normalizeTemplate(fields,old);
  const productCatalog=table==='products'?await prepareProductCatalog(DB,fields,old):null;
  if (['events','vehicle_maintenance'].includes(table)) {
    try { const normalized=validatePlanning({ ...old,...fields },old || {}); for(const key of ['payment_amount','paid_amount']) if(key in fields) fields[key]=normalized[key]; } catch (e) { check(false,400,e.message); }
  }
  if (table === 'events') {
    const merged = { ...old, ...fields };
    check((merged.cancellation_reason || '').length <= 1000,400,'İptal nedeni en fazla 1000 karakter olmalı.');
    if (merged.status === 'İptal Edildi' && (old?.status !== 'İptal Edildi' || 'cancellation_reason' in fields)) check(merged.cancellation_reason?.trim(),400,'İptal nedenini girin.');
    if (merged.status !== 'İptal Edildi') fields.cancellation_reason = '';
    check(merged.title.trim() && merged.description.trim(), 400, 'Etkinlik adı ve açıklaması zorunludur.');
    check(Date.parse(merged.end_date) >= Date.parse(merged.start_date), 400, 'Bitiş tarihi başlangıçtan önce olamaz.');
    for (const key of ['start_date', 'end_date']) if (key in fields) fields[key] = new Date(fields[key]).toISOString();
  }
  if (table === 'vehicles') {
    try { validateVehicleFields({ ...old, ...fields }); } catch (e) { check(false, 400, e.message); }
  }
  if (table === 'products' && 'stock_quantity' in fields) check(fields.stock_quantity >= 0 && fields.stock_quantity <= 1e9, 400, 'Stok 0–1.000.000.000 arasında olmalı.');
  if (table === 'products' && 'minimum_stock' in fields) check(fields.minimum_stock >= 0 && fields.minimum_stock <= 1e9, 400, 'Minimum stok geçersiz.');
  if (table === 'products' && 'storage_location' in fields) check(fields.storage_location.length <= 120, 400, 'Konum en fazla 120 karakter olmalı.');
  if(table==='products')for(const key of ['purchase_price_excl_vat','purchase_price_incl_vat'])if(key in fields)check(fields[key]>=0 && fields[key]<=1e10,400,'Alış fiyatı 0–10 milyar arasında olmalı.');
  if (table === 'vehicle_maintenance') {
    const merged = { quantity: 1, unit_cost: 0, labor_cost: 0, vat_rate: 20, due_km: 0, completed_km: 0, status: 'Planlandı', priority: 'Normal', job_type: 'Periyodik bakım', ...old, ...fields };
    if (old) check(!('vehicle' in fields) || fields.vehicle === old.vehicle, 409, 'Bakım kaydı başka araca taşınamaz. Yeni bir iş oluşturun.');
    try { validateVehicleFields(merged, true); fields.total_cost = maintenanceCost(merged).total; } catch (e) { check(false, 400, e.message); }
    for (const key of ['due_date','completed_date']) if (fields[key]) fields[key] = fields[key].slice(0, 10);
    if (fields.appointment_at) fields.appointment_at = new Date(fields.appointment_at).toISOString();
    if (merged.status !== 'Tamamlandı') { fields.completed_date = ''; fields.completed_km = 0; }
    if (merged.status !== 'İptal Edildi') fields.cancellation_reason = '';
  }
  fields.updated = new Date(Math.max(Date.now(), Date.parse(old?.updated || 0) + 1 || 0)).toISOString();
  const recordPrice=table==='products' && priceChanged(fields,old);
  if(recordPrice)fields.purchase_price_updated_at=fields.updated;
  if (!old) {
    fields.created = fields.updated;
    fields.id = id;
  }
  // The condition is evaluated inside the insert so two concurrent editors
  // cannot claim the same number or revision. Old imported duplicates stay intact.
  let guard = '';
  const params = [];
  if (table === 'invoices' && !old) {
    check(Number.isSafeInteger(fields.version) && fields.version > 0);
    guard = ' WHERE NOT EXISTS (SELECT 1 FROM invoices WHERE invoice_number=? COLLATE NOCASE)';
    params.push(fields.invoice_number);
    if (fields.original_invoice) {
      const { rows: family } = await invoiceFamily(DB, fields.original_invoice);
      const latest = family[0];
      const source = family.find((r) => r.id === (input.sourceId || fields.original_invoice));
      check(source && !latest.archived && !latest.deleted_at, 409, 'Teklif arşivde, silinmiş veya kaynak sürüm bulunamadı.');
      check(input.restoredFrom || source.status !== 'İptal Edildi', 409, 'İptal edilen teklif için yeni sürüm oluşturulamaz.');
      if (input.sourceId) check(input.expectedUpdated === source.updated, 409, 'Kaynak sürüm değişmiş.');
      if (input.expectedLatestId) check(input.expectedLatestId === latest.id, 409, 'Son sürüm değişmiş.');
      const sourceRecord = record('invoices', input.restoredFrom ? latest : source);
      const changes = Object.entries(fields).filter(([k, v]) => !['id','created','updated','version_history'].includes(k) &&
        JSON.stringify(sourceRecord[k]) !== JSON.stringify(model.fields[k]?.type === 'json' || model.fields[k]?.many ? JSON.parse(v) : v))
        .map(([field, value]) => ({ field, previousValue: sourceRecord[field], newValue:
          model.fields[field]?.type === 'json' || model.fields[field]?.many ? JSON.parse(value) : value }));
      fields.version_history = JSON.stringify([...(Array.isArray(record('invoices', latest).version_history) ? record('invoices', latest).version_history : []),
        { version: fields.version, sourceId: source.id, restoredFrom: input.restoredFrom || null,
          user: user.id, timestamp: fields.updated, changes }]);
      guard +=
        " AND EXISTS (SELECT 1 FROM invoices WHERE id=? AND original_invoice='' AND archived=0 AND deleted_at='')" +
        ' AND ?=(SELECT MAX(version)+1 FROM invoices WHERE id=? OR original_invoice=?)';
      params.push(fields.original_invoice, fields.version, fields.original_invoice, fields.original_invoice);
      guard += ' AND EXISTS (SELECT 1 FROM invoices WHERE id=? AND updated=?)';
      params.push(latest.id, latest.updated);
      if (input.sourceId) {
        guard +=
          ' AND EXISTS (SELECT 1 FROM invoices WHERE id=? AND updated=? AND (id=? OR original_invoice=?))';
        params.push(input.sourceId, input.expectedUpdated, fields.original_invoice, fields.original_invoice);
      }
    } else {
      check(fields.version === 1); fields.version_history = '[]';
      if(notePolicyRevision!==null){guard+=" AND EXISTS (SELECT 1 FROM quote_note_policy WHERE id='global' AND revision=?)";params.push(notePolicyRevision);}
      else guard+=' AND NOT EXISTS (SELECT 1 FROM quote_note_templates WHERE is_required=1 AND is_deleted=0)';
    }
  }
  const keys = Object.keys(fields);
  let updateGuard='';
  const productParams=[];
  if (table==='category' && old && fields.category_type && !JSON.parse(fields.category_type).includes('Ürün')) {
    updateGuard=' AND NOT EXISTS (SELECT 1 FROM products WHERE primary_category=?)';
    productParams.push(id);
  }
  if(table==='category' && fields.code_prefix) {
    const condition=' AND NOT EXISTS (SELECT 1 FROM category_prefixes WHERE prefix=? AND category_id<>?)';
    if(old){updateGuard+=condition;productParams.push(fields.code_prefix,id);}
    else {guard=' WHERE 1=1'+condition;params.push(fields.code_prefix,id);}
  }
  const codeExpression=productCatalog?.automatic
    ? "(SELECT prefix||'-'||printf('%05d',last_number) FROM product_code_sequences WHERE prefix=?)" : '?';
  if (productCatalog) {
    let conditions=productCatalog.guard;
    productParams.push(...productCatalog.params);
    if ((fields.product_code || productCatalog.automatic) && (!old || fields.product_code!==old.product_code)) {
      conditions+=' AND NOT EXISTS (SELECT 1 FROM products WHERE upper(trim(product_code))=upper('+codeExpression+') AND id<>?)';
      productParams.push(productCatalog.automatic?productCatalog.prefix:fields.product_code,id);
    }
    if (old) updateGuard=conditions;
    else { guard=' WHERE 1=1'+conditions; params.push(...productParams); }
  }
  const sql = old
    ? 'UPDATE ' +
      table +
      ' SET ' +
      keys.map((k) => '"' + k + '"=?').join(',') +
      ' WHERE id=? AND updated=?' + updateGuard + (table === 'invoices' ? ' AND NOT EXISTS (SELECT 1 FROM invoices newer WHERE newer.original_invoice=? AND newer.version>?)' : '') + ' RETURNING *'
    : 'INSERT INTO ' +
      table +
      ' (' +
      keys.map((k) => '"' + k + '"').join(',') +
      ') SELECT ' +
      keys.map(key => key==='product_code' && productCatalog?.automatic?codeExpression:'?').join(',') +
      guard +
      ' RETURNING *';
  let saved;
  try {
    for (const [name, file] of uploads) await FILES.put(prefix + name, await file.arrayBuffer());
    const statement = DB.prepare(sql)
      .bind(...keys.map(key=>key==='product_code' && productCatalog?.automatic?productCatalog.prefix:fields[key]), ...(old ? [id, old.updated, ...productParams, ...(table === 'invoices' ? [old.original_invoice || id, old.version] : [])] : params));
    let row;
    if (table === 'invoices') {
      const [result] = await DB.batch([statement, audit(DB, user, old ? 'invoice.update' : input.restoredFrom ? 'invoice.rollback' : fields.original_invoice ? 'invoice.version' : 'invoice.create',
        id, fields.original_invoice || old?.original_invoice || id,
        { version: fields.version ?? old?.version, sourceId: input.sourceId || null, restoredFrom: input.restoredFrom || null,
          note: fields.version_note || '', changes: Object.entries(fields).filter(([k, v]) => !['created','updated','id','version_history'].includes(k) && old?.[k] !== v)
            .map(([field, value]) => ({ field, previousValue: previous[field] ?? null,
              newValue: model.fields[field]?.type === 'json' || model.fields[field]?.many ? JSON.parse(value) : value })) }, true), ...workOrderStatements(DB,user,id,fields.updated)]);
      row = result.results[0];
    } else if (['quote_note_templates','product_templates','category','events','vehicles', 'vehicle_maintenance'].includes(table)) {
      const statements=[statement, audit(DB, user, `${table}.${old ? 'update' : 'create'}`, id,
        table === 'vehicle_maintenance' ? fields.vehicle || old.vehicle : id,
        { actorName: user.name || user.username, title: fields.title || old?.title || fields.plate_number || old?.plate_number,
          changes: Object.entries(fields).filter(([key, value]) => !['id','updated','created'].includes(key) && old?.[key] !== value)
            .map(([field, value]) => ({ field, previousValue: old?.[field] ?? null, newValue: value })) }, true)];
      if(table==='category' && fields.code_prefix)statements.push(DB.prepare('INSERT OR IGNORE INTO category_prefixes(prefix,category_id) SELECT ?,? WHERE changes()>0').bind(fields.code_prefix,id));
      if(table==='quote_note_templates')statements.push(DB.prepare("UPDATE quote_note_policy SET revision=revision+1 WHERE id='global' AND changes()>0"));
      const [result]=await DB.batch(statements);
      row = result.results[0];
    } else if (table === 'products') {
      const before = old?.stock_quantity || 0;
      const statements=[...(productCatalog.automatic?[advanceCode(DB,productCatalog.prefix)]:[]),statement];
      const rowIndex=statements.length-1;
      if(recordPrice)statements.push(priceHistoryStatement(DB,user,id,fields.updated));
      if ('stock_quantity' in fields && fields.stock_quantity!==before) statements.push(movementStatement(DB, user, { ...old, ...fields, id }, {
        kind: old ? 'count' : 'opening', quantity: fields.stock_quantity, before, after: fields.stock_quantity,
        delta: fields.stock_quantity - before, reason: old ? 'Ürün düzenleme ekranından stok güncellendi.' : 'Ürün oluşturulurken girilen başlangıç stoğu.',
      }));
      statements.push(productAudit(DB,user,id,fields,old,productCatalog.automatic));
      const results=await DB.batch(statements);
      row=results[rowIndex].results[0];
    } else {
      const [result]=await DB.batch([statement,audit(DB,user,table+'.'+(old?'update':'create'),id,id,{title:fields.name || fields.supplier_name || fields.title || old?.name || old?.supplier_name || old?.title || id,changes:Object.entries(fields).filter(([key,value])=>!['id','updated','created'].includes(key) && old?.[key]!==value).map(([field,value])=>({field,previousValue:previous[field]??null,newValue:model.fields[field]?.type==='json' || model.fields[field]?.many?JSON.parse(value):value}))},true)]);
      row=result.results[0];
    }
    check(
      row,
      409,
      table==='category'?'Kategori değişmiş veya önek başka bir kategoriye ait. Listeyi kontrol edin.':productCatalog ? 'Ürün kodu zaten kullanılıyor veya kategori / ürün değişmiş. Listeyi kontrol edin.' : guard
        ? 'Teklif numarası, sürümü veya not listesi değişmiş. Teklif listesini ve not seçimini yenileyip kontrol edin.'
        : 'Kayıt değişti, sayfayı yenileyin.',
    );
    saved = record(table, row);
  } catch (error) {
    await remove([...uploads.keys()]);
    if (productCatalog?.automatic && error.message?.includes('CHECK constraint failed')) check(false,409,'Bu kategori için kod numarası sınırına ulaşıldı. Yeni önekli bir kategori açın.');
    throw error;
  }
  const kept = new Set(fileNames(table, saved));
  await remove(fileNames(table, previous).filter((n) => !kept.has(n)));
  return json(saved);
}

export async function download({ DB, FILES }, user, collection, id, name) {
  const table = Object.keys(schema).find((t) => t === collection || schema[t].id === collection);
  check(table && (table !== 'users' || id === user.id), 404);
  check(table==='users' && id===user.id || canReadCollection(user,table),403,'Bu dosyayı görüntüleme yetkiniz yok.');
  const row = await DB.prepare('SELECT * FROM ' + table + ' WHERE id=?')
    .bind(id)
    .first();
  check(row && fileNames(table, record(table, row)).includes(name), 404);
  const file = await FILES.get(schema[table].id + '/' + id + '/' + name);
  check(file, 404);
  const types = new Map(
    Object.entries({
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      webp: 'image/webp',
      pdf: 'application/pdf',
    }),
  );
  const mime = types.get(name.split('.').pop().toLowerCase());
  return new Response(file.body, {
    headers: {
      'Content-Type': mime || 'application/octet-stream',
      'Content-Disposition':
        (mime ? 'inline' : 'attachment') + "; filename*=UTF-8''" + encodeURIComponent(name),
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "sandbox; default-src 'none'",
      'Cache-Control': 'private, no-store',
    },
  });
}
