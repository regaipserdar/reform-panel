import {Access} from '../../../access';
import React,{useState} from 'react';
import {Modal,ModalHeader,ModalBody,ModalFooter} from 'reactstrap';
import {matchesTemplate,noteSnapshot,sameNote} from '../../../domain/quoteNotes.mjs';
import '../../quote-notes/notes.css';

export default function GetAndSelectNotes({value,onChange,library,required=[]}){
  const [open,setOpen]=useState(false);
  return <section className="card card-body"><div className="quote-bar"><h4>Teklif notları</h4><div className="d-flex gap-2 flex-wrap"><button className="btn btn-light" disabled={library.loading} onClick={library.refresh}>Not listesini yenile</button><button className="btn btn-soft-primary" disabled={library.blocked} onClick={()=>setOpen(true)}>Notları düzenle</button></div></div>
    {library.loading && <p role="status" className="text-muted">Not kütüphanesi yükleniyor…</p>}
    {library.error && <p role="alert" className="text-danger">{library.error} Not listesini yenileyerek tekrar deneyin.</p>}
    {!value.length && <span className="text-muted">Henüz not seçilmedi.</span>}
    {value.map((note,index)=><p key={index} className="quote-note-copy"><strong>{note.category}</strong>{required.some(item=>sameNote(note,item)) && <span className="badge bg-danger-subtle text-danger ms-2">Zorunlu</span>}<br/>{note.text}</p>)}
    <Access module="admin"><a className="small mt-2 align-self-start" href="/reform-quote-notes" target="_blank" rel="noreferrer">Not kütüphanesini yönet <i className="ri-external-link-line"/></a></Access>
    {open && <NoteSelector initialNotes={value} items={library.policy?.items || []} required={required} onClose={()=>setOpen(false)} onSave={notes=>{onChange(notes);setOpen(false);}}/>}
  </section>;
}

export function NoteSelector({initialNotes,items,required,onClose,onSave}){
  const [selected,setSelected]=useState(initialNotes),[tab,setTab]=useState('library'),[search,setSearch]=useState('');
  const [category,setCategory]=useState('ÖZEL NOTLAR'),[text,setText]=useState('');
  const locked=note=>required.some(item=>sameNote(note,item));
  const groups=items.filter(item=>!item.is_deleted && (item.content+' '+item.category).toLocaleLowerCase('tr-TR').includes(search.toLocaleLowerCase('tr-TR'))).reduce((all,item)=>{(all[item.category] ||= []).push(item);return all;},Object.create(null));
  function toggle(item){
    const existing=selected.find(note=>matchesTemplate(note,item));
    if(existing && locked(existing))return;
    setSelected(old=>existing?old.filter(note=>!matchesTemplate(note,item)):[...old,{...noteSnapshot(item),required:false}]);
  }
  function add(){
    if(!category.trim() || !text.trim())return;
    setSelected(old=>[...old,{key:'manual-'+crypto.randomUUID(),category:category.trim(),text:text.trim()}]);setText('');
  }
  return <Modal isOpen size="lg" toggle={onClose} labelledBy="quote-notes-title"><ModalHeader id="quote-notes-title" toggle={onClose}>Teklif notları</ModalHeader><ModalBody>
    <div className="d-flex align-items-center justify-content-between gap-2 mb-2"><h5 className="mb-0">Seçilen notlar <span className="text-muted">({selected.length})</span></h5><button className="btn btn-sm btn-soft-primary" onClick={()=>setTab('manual')}>Özel not ekle</button></div>
    {!selected.length && <p className="text-muted border rounded p-3">Henüz not seçilmedi.</p>}
    <ul className="quote-note-selection">{selected.map((note,index)=><li key={index}><div><strong className="small text-muted">{note.category}</strong><p>{note.text}</p></div>{locked(note)?<span className="badge bg-danger-subtle text-danger mt-1">Zorunlu</span>:<button className="btn btn-sm btn-light" aria-label={'Notu kaldır: '+note.text} onClick={()=>setSelected(old=>old.filter((_,i)=>i!==index))}><i className="ri-close-line"/></button>}</li>)}</ul>
    <div className="btn-group w-100 my-4"><button className={'btn btn-'+(tab==='library'?'primary':'light')} onClick={()=>setTab('library')}>Not kütüphanesi</button><button className={'btn btn-'+(tab==='manual'?'primary':'light')} onClick={()=>setTab('manual')}>Manuel giriş</button></div>
    {tab==='library'?<div className="quote-note-library"><input aria-label="Kütüphanede not ara" className="form-control" placeholder="Not veya kategori ara…" value={search} onChange={e=>setSearch(e.target.value)}/><p className="small text-muted mt-2">Seçili notların kayıtlı metni korunur. Güncel metni almak için isteğe bağlı notu kaldırıp yeniden seçin.</p>{Object.entries(groups).map(([name,notes])=><div key={name}><h6>{name}</h6>{notes.map(item=>{const current=selected.find(note=>matchesTemplate(note,item));return <label key={item.id}><input className="form-check-input" type="checkbox" checked={!!current} disabled={!!current && locked(current)} onChange={()=>toggle(item)}/><span>{item.content}{item.is_required?<small className="d-block text-danger mt-1">Yeni teklifler için zorunlu</small>:item.is_default?<small className="d-block text-primary mt-1">Varsayılan seçim</small>:null}</span></label>;})}</div>)}{!Object.keys(groups).length && <p className="text-muted">Seçilebilecek not bulunamadı.</p>}</div>:<div className="card card-body mb-0"><label>Kategori<input className="form-control mt-1 mb-3" maxLength={120} value={category} onChange={e=>setCategory(e.target.value)}/></label><label>Özel not<textarea className="form-control mt-1" rows="4" maxLength={8000} value={text} onChange={e=>setText(e.target.value)}/></label><p className="text-muted small">Yalnızca bu teklife eklenir; kütüphaneye kaydedilmez.</p><button className="btn btn-outline-primary align-self-start" disabled={!category.trim() || !text.trim()} onClick={add}>Seçime ekle</button></div>}
  </ModalBody><ModalFooter>{text.trim() && <span className="small text-muted me-auto">Özel notu seçime ekleyin veya metni temizleyin.</span>}<button className="btn btn-light" onClick={onClose}>Vazgeç</button><button className="btn btn-primary" disabled={!!text.trim()} onClick={()=>onSave(selected)}>Seçimi uygula</button></ModalFooter></Modal>;
}
