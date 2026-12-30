export const noteSnapshot = item => ({key:item.legacy_key || item.id,template_id:item.id,template_updated:item.updated,category:item.category,text:item.content,required:!!item.is_required});
export const matchesTemplate = (note,item) => note.template_id===item.id || note.key===item.id || (!!item.legacy_key && note.key===item.legacy_key);
export const sameNote = (left,right) => left.text===right.text && left.category===right.category && (left.template_id && right.template_id ? left.template_id===right.template_id : left.key===right.key);
export function applyNotePolicy(notes,policy,defaults=false) {
  const active=policy.items.filter(item=>!item.is_deleted);
  const required=active.filter(item=>item.is_required);
  const remaining=notes.filter(note=>!required.some(item=>matchesTemplate(note,item))).map(note=>({...note,required:false}));
  const result=[...required.map(noteSnapshot),...remaining];
  if(defaults)for(const item of active.filter(item=>item.is_default))if(!result.some(note=>matchesTemplate(note,item)))result.push(noteSnapshot(item));
  return result;
}
export function validateNoteTemplate(value) {
  if(!value.category?.trim() || value.category.length>120)throw Error('Kategori adı 1–120 karakter olmalı.');
  if(!value.content?.trim() || value.content.length>8000)throw Error('Not metni 1–8.000 karakter olmalı.');
  if(!Number.isSafeInteger(Number(value.sort_order)) || Number(value.sort_order)<0 || Number(value.sort_order)>100000)throw Error('Sıra 0–100.000 arasında bir tam sayı olmalı.');
}
