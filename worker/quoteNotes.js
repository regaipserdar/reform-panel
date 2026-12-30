import {check,json,record} from './common.js';
import {noteSnapshot,sameNote,validateNoteTemplate} from '../FrontEnd/src/domain/quoteNotes.mjs';

export async function notePolicy(db) {
  const [meta,rows]=await db.batch([db.prepare("SELECT revision FROM quote_note_policy WHERE id='global'"),db.prepare('SELECT * FROM quote_note_templates WHERE is_deleted=0 ORDER BY sort_order,id')]);
  return {revision:meta.results[0].revision,items:rows.results.map(row=>record('quote_note_templates',row))};
}
export async function readNotePolicy(db){return json(await notePolicy(db));}
export function normalizeNoteTemplate(fields,old){
  const value={...old,...fields};value.category=value.category?.trim();value.content=value.content?.trim();
  try{validateNoteTemplate({...value,sort_order:value.sort_order ?? 0});}catch(error){check(false,400,error.message);}
  fields.category=value.category;fields.content=value.content;
  if(value.is_required)fields.is_default=1;
}
const parse=value=>typeof value==='string'?JSON.parse(value):value;
function normalizedNotes(value,required){
  const notes=parse(value) || [];
  check(Array.isArray(notes) && notes.length<=200,400,'Teklif en fazla 200 not içerebilir.');
  for(const note of notes)check(note && typeof note==='object' && typeof note.text==='string' && note.text.trim() && note.text.length<=8000 && typeof note.category==='string' && note.category.length<=120,400,'Teklif notu veya kategorisi geçersiz.');
  for(const note of required)check(notes.some(candidate=>sameNote(candidate,note)),400,'Zorunlu teklif notu kaldırılamaz veya değiştirilemez. Not listesini kontrol edin.');
  return JSON.stringify(notes.map(note=>required.some(requiredNote=>sameNote(note,requiredNote))?{...note,required:true}:'required' in note?{...note,required:false}:note));
}
export async function prepareInvoiceNotes(db,fields,old,input) {
  if(old){
    if('notes' in fields)fields.notes=normalizedNotes(fields.notes,parse(old.required_notes) || []);
    return null;
  }
  if(fields.original_invoice){
    const source=await db.prepare('SELECT notes,required_notes FROM invoices WHERE id=?').bind(input.sourceId || fields.original_invoice).first();
    check(source,400,'Kaynak teklif bulunamadı.');
    fields.required_notes=source.required_notes;
    fields.notes=normalizedNotes(fields.notes ?? source.notes,parse(source.required_notes));
    return null;
  }
  const policy=await notePolicy(db);
  const required=policy.items.filter(item=>item.is_required).map(noteSnapshot);
  const supplied='note_policy_revision' in input;
  if(supplied || required.length)check(Number.isSafeInteger(input.note_policy_revision) && input.note_policy_revision===policy.revision,409,'Teklif not listesi değişmiş. Not listesini yenileyip seçimi kontrol edin.');
  fields.required_notes=JSON.stringify(required);
  fields.notes=normalizedNotes(fields.notes,required);
  return supplied?policy.revision:null;
}
