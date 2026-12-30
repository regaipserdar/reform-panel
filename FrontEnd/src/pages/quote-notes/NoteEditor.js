import React,{useRef,useState} from 'react';
import {Modal,ModalHeader,ModalBody} from 'reactstrap';
import {validateNoteTemplate} from '../../domain/quoteNotes.mjs';
import Select from '../../Components/Common/TurkishSelect';

export default function NoteEditor({pb,record,categories,onClose,onSaved}) {
  const [draft,setDraft]=useState(record || {category:'',content:'',sort_order:100,is_default:false,is_required:false});
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [newCategory,setNewCategory]=useState(false);
  const pending=useRef(false);
  const categoryOptions=[...new Set([...categories,record?.category].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr')).map(value=>({value,label:value}));
  const createCategory={value:null,label:'+ Yeni kategori ekle',isNew:true};
  const close=()=>{if(!pending.current)onClose();};
  async function save(event){
    event.preventDefault();if(pending.current)return;
    const body={category:draft.category.trim(),content:draft.content.trim(),sort_order:Number(draft.sort_order),is_default:!!(draft.is_default || draft.is_required),is_required:!!draft.is_required};
    try{validateNoteTemplate(body);}catch(error){setError(error.message);return;}
    pending.current=true;setBusy(true);setError('');
    try{
      const saved=record?await pb.collection('quote_note_templates').update(record.id,{...body,expectedUpdated:record.updated}):await pb.collection('quote_note_templates').create(body);
      onSaved(saved);
    }catch(error){setError(error.message || 'Not kaydedilemedi.');}finally{pending.current=false;setBusy(false);}
  }
  return <Modal isOpen size="lg" toggle={close} labelledBy="note-editor-title">
    <ModalHeader id="note-editor-title" toggle={close}>{record?'Notu düzenle':'Yeni teklif notu'}</ModalHeader>
    <ModalBody><form onSubmit={save}><fieldset disabled={busy}>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      <div className="row g-3">
        <div className="col-md-9"><label htmlFor="note-category">Kategori</label><Select inputId="note-category" className="mt-1" autoFocus isDisabled={busy} placeholder="Kategori seçin…" options={[...categoryOptions,createCategory]} value={newCategory?createCategory:categoryOptions.find(option=>option.value===draft.category) || null} onChange={option=>{setNewCategory(!!option?.isNew);setDraft({...draft,category:option?.isNew?'':option?.value || ''});}}/>
          {newCategory && <label className="d-block mt-2">Yeni kategori adı<input className="form-control mt-1" autoFocus value={draft.category} maxLength={120} required onChange={e=>setDraft({...draft,category:e.target.value})}/></label>}
        </div>
        <label className="col-md-3">Sıra<input className="form-control mt-1" type="number" min="0" max="100000" step="1" required value={draft.sort_order} onChange={e=>setDraft({...draft,sort_order:e.target.value})}/></label>
        <label className="col-12">Not metni<textarea className="form-control mt-1" rows="6" required maxLength={8000} value={draft.content} onChange={e=>setDraft({...draft,content:e.target.value})}/><span className="small text-muted">{draft.content.length.toLocaleString('tr-TR')} / 8.000 karakter</span></label>
      </div>
      <div className="quote-note-options my-3">
        <label><input className="form-check-input" type="checkbox" checked={!!(draft.is_default || draft.is_required)} disabled={busy || !!draft.is_required} onChange={e=>setDraft({...draft,is_default:e.target.checked})}/><span><strong>Varsayılan not</strong><small>Yeni tekliflerde seçili gelir. İstenirse tekliften kaldırılır.</small></span></label>
        <label><input className="form-check-input" type="checkbox" checked={!!draft.is_required} onChange={e=>setDraft({...draft,is_required:e.target.checked,is_default:e.target.checked || draft.is_default})}/><span><strong>Zorunlu not</strong><small>Yeni tekliflere otomatik eklenir; tekliften kaldırılamaz veya değiştirilemez.</small></span></label>
      </div>
      <p className="text-muted small">Kayıtlı teklifler ve bunların yeni sürümleri kendi notlarını korur. Kütüphane değişiklikleri geçmiş teklifleri değiştirmez.</p>
      <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-light" onClick={close}>Vazgeç</button><button className="btn btn-primary" type="submit">{busy?'Kaydediliyor…':'Notu kaydet'}</button></div>
    </fieldset></form></ModalBody>
  </Modal>;
}
