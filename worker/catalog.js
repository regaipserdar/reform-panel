import { check } from './common.js';
import { validateTemplate, validateSpecs } from '../FrontEnd/src/domain/catalog.mjs';

export function validateCategory(fields, old) {
  if ('brand_name' in fields) {
    fields.brand_name=fields.brand_name.trim();
    check(fields.brand_name && fields.brand_name.length<=160,400,'Kategori adı 1–160 karakter olmalı.');
  }
  if ('group_name' in fields) check(fields.group_name.length<=120,400,'Grup adı en fazla 120 karakter olmalı.');
  if ('code_prefix' in fields) {
    fields.code_prefix=fields.code_prefix.trim().toUpperCase();
    check(!fields.code_prefix || /^[A-Z][A-Z0-9]{1,7}$/.test(fields.code_prefix),400,'Önek 2–8 karakter olmalı: A–Z ve 0–9.');
  }
  if ('category_type' in fields)check(JSON.parse(fields.category_type).length>0,400,'En az bir kategori türü seçin.');
}

export async function prepareProductCatalog(db, fields, old) {
  if ('technical_specs' in fields) {
    try { validateSpecs(JSON.parse(fields.technical_specs)); } catch(error) { check(false,400,error.message); }
  }
  const merged={...old,...fields};
  let category=null;
  if (merged.primary_category) {
    category=await db.prepare('SELECT * FROM category WHERE id=?').bind(merged.primary_category).first();
    check(category,400,'Ana kategori bulunamadı.');
    check(JSON.parse(category.category_type).includes('Ürün'),400,'Ana kategori ürün türünde olmalı.');
    if (!old || old.primary_category!==category.id) check(!category.is_archived,409,'Arşivlenmiş kategori seçilemez.');
    const related=JSON.parse(merged.category_relation || '[]');
    fields.category_relation=JSON.stringify([...new Set([category.id,...related])]);
  }
  if (merged.catalog_template) {
    const template=await db.prepare('SELECT * FROM product_templates WHERE id=?').bind(merged.catalog_template).first();
    check(template && template.category===category?.id,400,'Ürün şablonu seçilen ana kategoriyle uyumlu değil.');
    if(!old || old.catalog_template!==merged.catalog_template)check(!template.is_archived,409,'Arşivlenmiş şablon yeni ürün için seçilemez.');
  }
  const automatic=!old && category?.code_prefix && !String(fields.product_code || '').trim();
  if ('product_code' in fields || automatic) fields.product_code=String(fields.product_code || '').trim();
  check((fields.product_code || '').length<=100,400,'Ürün kodu en fazla 100 karakter olmalı.');
  if (!old && category?.code_prefix && fields.product_code) {
    fields.product_code=fields.product_code.toUpperCase();
    check(fields.product_code.startsWith(category.code_prefix+'-'),400,'Ürün kodu '+category.code_prefix+'- ile başlamalı. Boş bırakırsanız otomatik oluşturulur.');
  }
  // Category reads above are advisory. This predicate runs within the write
  // transaction, so an archive/type change cannot race a new assignment.
  const assigning=category && (!old || old.primary_category!==category.id);
  let guard=assigning?" AND EXISTS (SELECT 1 FROM category WHERE id=? AND is_archived=0 AND code_prefix=? AND EXISTS (SELECT 1 FROM json_each(category_type) WHERE value='Ürün'))":'';
  const params=assigning?[category.id,category.code_prefix]:[];
  if(merged.catalog_template && (!old || old.catalog_template!==merged.catalog_template)) {
    guard+=' AND EXISTS (SELECT 1 FROM product_templates WHERE id=? AND category=? AND is_archived=0)';
    params.push(merged.catalog_template,category.id);
  }
  return {automatic:!!automatic,prefix:category?.code_prefix,guard,params};
}

export function normalizeTemplate(fields,old) {
  const merged={...old,...fields};
  check(!old || !('category' in fields) || fields.category===old.category,409,'Şablon başka kategoriye taşınamaz. O kategoride yeni şablon oluşturun.');
  const spec_fields=JSON.parse(merged.spec_fields || '[]');
  const value={...merged,title:merged.title?.trim(),name_pattern:merged.name_pattern?.trim(),spec_fields:Array.isArray(spec_fields)?spec_fields.map(f=>typeof f==='string'?f.trim():f):spec_fields};
  try {validateTemplate(value);}catch(error){check(false,400,error.message);}
  fields.title=value.title;fields.name_pattern=value.name_pattern;fields.spec_fields=JSON.stringify(value.spec_fields);
}

export function advanceCode(db,prefix) {
  // Read legacy/manual numeric codes inside the same atomic batch as the insert.
  // Counters survive product deletion, so generated codes are never recycled.
  return db.prepare(`INSERT INTO product_code_sequences(prefix,last_number)
    VALUES (?1,1+COALESCE((SELECT MAX(CAST(substr(product_code,length(?1)+2) AS INTEGER)) FROM products
      WHERE upper(substr(product_code,1,length(?1)+1))=?1||'-'
      AND substr(product_code,length(?1)+2)<>'' AND substr(product_code,length(?1)+2) NOT GLOB '*[^0-9]*'),0))
    ON CONFLICT(prefix) DO UPDATE SET last_number=max(last_number+1,excluded.last_number)`).bind(prefix);
}

export function productAudit(db,user,id,fields,old,automatic) {
  const changes=Object.entries(fields).filter(([key,value])=>!['id','updated','created'].includes(key) && old?.[key]!==value)
    .map(([field,value])=>({field,previousValue:old?.[field]??null,newValue:value}));
  const codeIndex=changes.findIndex(change=>change.field==='product_code');
  const details=JSON.stringify({actorName:user.name || user.username,title:fields.product_name || old?.product_name || id,changes});
  const expression=automatic && codeIndex>=0 ? `json_set(?, '$.changes[${codeIndex}].newValue', (SELECT product_code FROM products WHERE id=?))` : '?';
  return db.prepare('INSERT INTO audit_log(id,actor_id,action,entity_id,root_id,details,created) SELECT ?,?,?,?,?,'+expression+',? WHERE changes()>0')
    .bind(crypto.randomUUID(),user.id,'products.'+(old?'update':'create'),id,id,details,...(automatic && codeIndex>=0?[id]:[]),fields.updated);
}
