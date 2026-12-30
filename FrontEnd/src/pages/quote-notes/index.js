import React,{useEffect,useRef,useState} from 'react';
import {Modal,ModalHeader,ModalBody,ModalFooter} from 'reactstrap';
import {usePocketBase} from '../../PocketBaseContext';
import Select from '../../Components/Common/TurkishSelect';
import NoteEditor from './NoteEditor';
import './notes.css';

export default function QuoteNotes(){
  const pb=usePocketBase();
  const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
  const [attempt,setAttempt]=useState(0),[search,setSearch]=useState(''),[category,setCategory]=useState(''),[filter,setFilter]=useState('active');
  const [edit,setEdit]=useState(null),[remove,setRemove]=useState(null),[busy,setBusy]=useState(false);
  const pending=useRef(false);
  useEffect(()=>{
    let active=true;setLoading(true);setError('');document.title='Teklif notları | Reform Panel';
    pb.collection('quote_note_templates').getFullList({sort:'sort_order'}).then(data=>{if(active)setRows(data);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[pb,attempt]);
  const activeRows=rows.filter(row=>!row.is_deleted);
  const categories=[...new Set(rows.map(row=>row.category))].sort((a,b)=>a.localeCompare(b,'tr'));
  const visible=rows.filter(row=>(filter==='deleted'?row.is_deleted:!row.is_deleted) && (filter!=='required' || row.is_required) && (filter!=='default' || row.is_default) && (!category || row.category===category) && (row.content+' '+row.category).toLocaleLowerCase('tr-TR').includes(search.toLocaleLowerCase('tr-TR'))).sort((a,b)=>a.sort_order-b.sort_order || a.id.localeCompare(b.id));
  const groups=visible.reduce((all,row)=>{(all[row.category] ||= []).push(row);return all;},Object.create(null));
  const merge=saved=>setRows(old=>[...old.filter(row=>row.id!==saved.id),saved]);
  async function changeDeleted(row){
    if(pending.current)return;pending.current=true;setBusy(true);setError('');
    try{const saved=await pb.collection('quote_note_templates').update(row.id,{is_deleted:!row.is_deleted,expectedUpdated:row.updated});merge(saved);setNotice(row.is_deleted?'Not geri yüklendi.':'Not silinenlere taşındı. Kayıtlı teklifler korundu.');setRemove(null);}
    catch(e){setError(e.message);}finally{pending.current=false;setBusy(false);}
  }
  const filters=[['active','Aktif notlar'],['default','Varsayılanlar'],['required','Zorunlu notlar'],['deleted','Silinenler']].map(([value,label])=>({value,label}));
  return <div className="page-content quote-note-admin"><div className="container-fluid">
    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4"><div><span className="quote-note-eyebrow">YÖNETİM</span><h2 className="mt-1 mb-2">Teklif notları</h2><p className="text-muted mb-0">Tekliflerde kullanılacak metinleri, varsayılan seçimleri ve zorunlu notları yönetin.</p></div><button className="btn btn-primary" disabled={loading} onClick={()=>setEdit({})}><i className="ri-add-line me-1"/>Yeni not ekle</button></div>
    <div className="quote-note-stats mb-4">{[['Aktif not',activeRows.length],['Varsayılan',activeRows.filter(row=>row.is_default).length],['Zorunlu',activeRows.filter(row=>row.is_required).length],['Kategori',new Set(activeRows.map(row=>row.category)).size]].map(([label,count])=><div key={label}><span>{label}</span><strong>{loading?'—':count}</strong></div>)}</div>
    {!remove && error && <div role="alert" className="alert alert-danger">{error} <button className="btn btn-sm btn-light" onClick={()=>setAttempt(n=>n+1)}>Listeyi yenile</button></div>}
    {notice && <div role="status" className="alert alert-success">{notice}</div>}
    <section className="card card-body"><div className="quote-note-filters"><input className="form-control" aria-label="Notlarda ara" placeholder="Metin veya kategori ara…" value={search} onChange={e=>setSearch(e.target.value)}/><Select aria-label="Not kategorisi" options={[{value:'',label:'Tüm kategoriler'},...categories.map(value=>({value,label:value}))]} value={{value:category,label:category || 'Tüm kategoriler'}} onChange={option=>setCategory(option.value)}/><Select aria-label="Not listesi" options={filters} value={filters.find(option=>option.value===filter)} onChange={option=>setFilter(option.value)}/><button className="btn btn-light" disabled={loading} onClick={()=>setAttempt(n=>n+1)}>Yenile</button></div>
      <p className="small text-muted mt-3 mb-0">Varsayılan notlar yeni teklifte seçili gelir. Zorunlu notlar ayrıca kilitlenir. Kategori adı tek başına zorunluluk belirlemez.</p>
    </section>
    {loading?<p role="status">Notlar yükleniyor…</p>:Object.entries(groups).map(([name,items])=><section className="card quote-note-group" key={name}><header><h3>{name}</h3><span>{items.length} not</span></header>{items.map(row=><article key={row.id}><div className="quote-note-order" title="Sıra">{row.sort_order}</div><div className="quote-note-text"><p>{row.content}</p><div className="d-flex gap-2 flex-wrap">{row.is_deleted?<span className="badge bg-light text-muted">Silindi</span>:<><span className={'badge '+(row.is_required?'bg-danger-subtle text-danger':row.is_default?'bg-primary-subtle text-primary':'bg-light text-muted')}>{row.is_required?'Zorunlu':row.is_default?'Varsayılan':'İsteğe bağlı'}</span></>}</div></div><div className="quote-note-actions">{!row.is_deleted && <button className="btn btn-sm btn-light" onClick={()=>setEdit(row)} aria-label={'Notu düzenle: '+row.content}>Düzenle</button>}<button disabled={busy} className={'btn btn-sm '+(row.is_deleted?'btn-outline-primary':'btn-outline-danger')} onClick={()=>row.is_deleted?changeDeleted(row):(setError(''),setRemove(row))}>{row.is_deleted?'Geri yükle':'Sil'}</button></div></article>)}</section>)}
    {!loading && !visible.length && <div className="card card-body text-center py-5"><h4>Bu listede not bulunamadı</h4><p className="text-muted mb-0">Filtreleri değiştirebilir veya yeni bir not ekleyebilirsiniz.</p></div>}
    {edit && <NoteEditor pb={pb} record={edit.id?edit:null} categories={categories} onClose={()=>setEdit(null)} onSaved={saved=>{merge(saved);setEdit(null);setNotice('Not kaydedildi.');}}/>}
    <Modal isOpen={!!remove} toggle={()=>{if(!busy)setRemove(null);}} labelledBy="remove-note-title"><ModalHeader id="remove-note-title" toggle={()=>{if(!busy)setRemove(null);}}>Not silinsin mi?</ModalHeader><ModalBody>{error && <div role="alert" className="alert alert-danger">{error}</div>}<p className="quote-note-copy">{remove?.content}</p><p className="mb-0">Yeni teklif seçimlerinden kaldırılır. Kayıtlı teklifler korunur; notu “Silinenler” listesinden geri yükleyebilirsiniz.</p></ModalBody><ModalFooter><button className="btn btn-light" disabled={busy} onClick={()=>setRemove(null)}>Vazgeç</button><button className="btn btn-danger" disabled={busy} onClick={()=>changeDeleted(remove)}>{busy?'Siliniyor…':'Notu sil'}</button></ModalFooter></Modal>
  </div></div>;
}
