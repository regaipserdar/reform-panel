import React, {useEffect,useRef,useState} from 'react';
import {Alert,Button,Card,CardBody,Container,Input,Label,Modal,ModalHeader,ModalBody,Form,Table} from 'reactstrap';
import {Link} from 'react-router-dom';
import Select from '../../Components/Common/TurkishSelect';
import BreadCrumb from '../../Components/Common/BreadCrumb';
import {usePocketBase} from '../../PocketBaseContext';
import {catalog,serviceCatalog} from '../../domain/catalog.mjs';
import '../reform-Products/catalog/catalog.css';
import TemplateEditor from '../reform-Products/catalog/TemplateEditor';

const types=[['Ürün','Ürün'],['Hizmet','Hizmet'],['Düzenli Bakim','Düzenli bakım']].map(([value,label])=>({value,label}));
const blank={brand_name:'',group_name:'',code_prefix:'',category_type:['Ürün'],is_archived:false};
export default function CategoryManagement() {
  document.title='Kategoriler ve şablonlar | Reform Panel';
  const pb=usePocketBase();
  const [rows,setRows]=useState([]),[loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0);
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[search,setSearch]=useState(''),[tab,setTab]=useState('categories');
  const [draft,setDraft]=useState(null),[formError,setFormError]=useState(''),[busy,setBusy]=useState(false),[remove,setRemove]=useState(null);
  const [templates,setTemplates]=useState([]),[templateEdit,setTemplateEdit]=useState(null);
  const pending=useRef(false);
  useEffect(()=>{
    let active=true;setLoading(true);setError('');
    Promise.all([pb.collection('category').getFullList({sort:'brand_name'}),pb.collection('product_templates').getFullList({sort:'title'})]).then(([data,records])=>{if(active){setRows(data.sort((a,b)=>(a.group_name || "").localeCompare(b.group_name || "","tr") || a.brand_name.localeCompare(b.brand_name,"tr")));setTemplates(records);}})
      .catch(e=>{if(active)setError(e.message || 'Kategoriler yüklenemedi.');}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[pb,attempt]);
  const query=search.trim().toLocaleLowerCase('tr-TR');
  const filtered=rows.filter(c=>[c.brand_name,c.code_prefix,c.group_name,...c.category_type].join(' ').toLocaleLowerCase('tr-TR').includes(query));
  const open=row=>{setDraft(row?{...row}:{...blank});setFormError('');};
  async function save(event) {
    event.preventDefault();if(pending.current)return;
    if(!draft.brand_name.trim() || !draft.category_type.length){setFormError('Kategori adı ve türü zorunludur.');return;}
    if(draft.code_prefix && !/^[A-Z][A-Z0-9]{1,7}$/.test(draft.code_prefix)){setFormError('Önek 2–8 karakter olmalı: A–Z ve 0–9.');return;}
    pending.current=true;setBusy(true);setFormError('');
    try {
      const body={brand_name:draft.brand_name.trim(),code_prefix:draft.code_prefix,group_name:draft.group_name.trim(),category_type:draft.category_type,is_archived:draft.is_archived,...(draft.id?{expectedUpdated:draft.updated}:{})};
      if(draft.id)await pb.collection('category').update(draft.id,body);else await pb.collection('category').create(body);
      setDraft(null);setNotice('Kategori kaydedildi.');setAttempt(n=>n+1);
    } catch(e){setFormError(e.message || 'Kategori kaydedilemedi.');}finally{pending.current=false;setBusy(false);}
  }
  async function deleteCategory() {
    if(pending.current)return;pending.current=true;setBusy(true);setFormError('');
    try{await pb.collection('category').delete(remove.id);setRemove(null);setNotice('Kategori silindi.');setAttempt(n=>n+1);}
    catch(e){setFormError(e.message || 'Kategori silinemedi.');}finally{pending.current=false;setBusy(false);}
  }
  return <div className="page-content"><Container fluid>
    <BreadCrumb title="Kategoriler ve şablonlar" pageTitle="Ürün yönetimi"/>
    {notice && <Alert color="success" toggle={()=>setNotice('')}>{notice}</Alert>}
    {error && <Alert color="danger">{error}<Button color="link" onClick={()=>setAttempt(n=>n+1)}>Yeniden dene</Button></Alert>}
    <div className="catalog-summary"><div><strong>{rows.filter(c=>c.category_type.includes('Ürün') && !c.is_archived).length}</strong><span>Aktif ürün kategorisi</span></div>
      <div><strong>{templates.filter(t=>!t.is_archived && rows.some(c=>c.id===t.category && c.category_type.includes('Ürün'))).length}</strong><span>Ürün şablonu</span></div><div><strong>{templates.filter(t=>rows.some(c=>c.id===t.category && !c.category_type.includes('Ürün'))).length}</strong><span>Hizmet kalıbı</span></div>
      <div className="ms-auto align-self-center text-muted">Kod düzeni <code>ÖNEK-00001</code><br/><small>Mevcut ürün kodları korunur.</small></div></div>
    <Card><CardBody><div className="d-flex justify-content-between align-items-center gap-3 flex-wrap mb-3">
      <div className="d-flex gap-2"><Button color={tab==='categories'?'primary':'light'} onClick={()=>setTab('categories')}>Kategoriler</Button><Button color={tab==='templates'?'primary':'light'} onClick={()=>setTab('templates')}>Ürün ve hizmet kalıpları</Button></div>
      <Button color="primary" onClick={()=>open(null)}>Yeni kategori</Button></div>
      <Input type="search" aria-label="Kategori veya şablon ara" placeholder="Kategori, önek veya ürün adı ara…" value={search} onChange={event=>setSearch(event.target.value)} className="mb-3"/>
      {tab==='categories'?<div className="table-responsive"><Table className="align-middle"><thead><tr><th>Kategori</th><th>Üst grup</th><th>Önek</th><th>Tür</th><th>Durum</th><th>İşlem</th></tr></thead><tbody>
        {loading?<tr><td colSpan="6">Kategoriler yükleniyor…</td></tr>:filtered.map(c=><tr key={c.id}><td className="fw-medium">{c.brand_name}</td><td>{c.group_name || '—'}</td><td><code>{c.code_prefix || '—'}</code></td><td>{c.category_type.map(t=>t.replace('Bakim','Bakım')).join(', ')}</td>
          <td><span className={'badge '+(c.is_archived?'bg-secondary-subtle text-secondary':'bg-success-subtle text-success')}>{c.is_archived?'Arşiv':'Aktif'}</span></td><td><div className="d-flex gap-2"><Button size="sm" color="light" aria-label={c.brand_name+' düzenle'} onClick={()=>open(c)}>Düzenle</Button>
            {!c.code_prefix && !c.catalog_key && <Button size="sm" color="light" onClick={()=>{setFormError('');setRemove(c);}}>Sil</Button>}</div></td></tr>)}
        {!loading && !filtered.length && <tr><td colSpan="6" className="text-center text-muted py-4">Kategori bulunamadı.</td></tr>}
      </tbody></Table></div>:<>
        <p className="text-muted">Reform’un ürün ve sistem gruplarından hazırlanmış düzenlenebilir kart kalıpları. Marka, model, teknik değer, fiyat ve stok bilgilerini ürün belgesine göre siz girin. <a href="https://www.reformyangin.com/" target="_blank" rel="noreferrer">Kaynak site ↗</a></p>
        <div className="catalog-library">{rows.filter(c=>[c.brand_name,c.code_prefix,c.group_name,...templates.filter(t=>t.category===c.id).map(t=>t.title)].join(' ').toLocaleLowerCase('tr-TR').includes(query)).map(c=>{
          const items=templates.filter(t=>t.category===c.id);
          const isProduct=c.category_type.includes('Ürün');
          const source=[...catalog,...serviceCatalog].find(source=>source.key===c.catalog_key)?.source;
          return <details key={c.id} open={!!query || undefined}><summary><code>{c.code_prefix || '—'}</code>{c.brand_name}<span className="text-muted ms-2">{items.length}</span>{c.is_archived && <span className="badge bg-secondary ms-2">Arşiv</span>}</summary>
            <div className="d-flex justify-content-between gap-2 my-3"><Button type="button" size="sm" color="light" onClick={()=>open(c)}>Kategoriyi düzenle</Button><Button type="button" size="sm" color="soft-primary" onClick={()=>setTemplateEdit({category:c,record:null})}>Yeni şablon</Button></div>
            <p className="small text-muted">{c.group_name} {source && <>· <a href={source} target="_blank" rel="noreferrer">Kaynak ↗</a></>}</p>
            {items.map(t=><div key={t.id} className="catalog-template-row"><div><strong>{t.title}</strong>{t.is_archived && <span className="badge bg-secondary ms-2">Arşiv</span>}<small>{t.unit} · {t.spec_fields.join(' · ')}</small><small>{t.name_pattern}</small></div>
              <div className="d-flex flex-column gap-2"><Button type="button" size="sm" color="light" aria-label={'Şablonu düzenle: '+t.title} onClick={()=>setTemplateEdit({category:c,record:t})}>Düzenle</Button>
              {isProduct && !c.is_archived && !t.is_archived && <Link to={'/reform-products/add?template='+t.id} className="btn btn-sm btn-soft-primary">Kullan</Link>}</div></div>)}
            {!items.length && <p className="text-muted mb-0">Bu kategoriye kendi ürün adı ve teknik alan şablonunuzu ekleyin.</p>}
          </details>;
        })}</div>
      </>}
    </CardBody></Card>
    <Modal isOpen={!!draft} toggle={()=>!busy && setDraft(null)} labelledBy="category-title"><ModalHeader id="category-title" toggle={()=>!busy && setDraft(null)}>{draft?.id?'Kategori düzenle':'Yeni kategori'}</ModalHeader><ModalBody>
      {draft && <Form onSubmit={save}><fieldset disabled={busy}>{formError && <Alert color="danger">{formError}</Alert>}
        <Label for="category-name">Kategori adı</Label><Input id="category-name" maxLength={160} value={draft.brand_name} onChange={e=>setDraft({...draft,brand_name:e.target.value})} className="mb-3"/>
        <Label for="category-group">Üst grup</Label><Input id="category-group" maxLength={120} value={draft.group_name} onChange={e=>setDraft({...draft,group_name:e.target.value})} className="mb-3"/>
        <Label for="category-prefix">Ürün kodu öneki</Label><Input id="category-prefix" maxLength={8} value={draft.code_prefix} onChange={e=>setDraft({...draft,code_prefix:e.target.value.toUpperCase()})}/>
        <p className="small text-muted mt-1">Örnek: YAL → YAL-00001. Önek değişirse yeni ürünler güncel öneki kullanır. Mevcut ürün kodları korunur. Önceden kullanılan önek bu kategoriye ait kalır.</p>
        <Label for="category-type">Kategori türü</Label><Select inputId="category-type" isMulti isDisabled={busy} options={types} value={types.filter(t=>draft.category_type.includes(t.value))} onChange={items=>setDraft({...draft,category_type:(items || []).map(t=>t.value)})}/>
        <div className="form-check my-3"><Input id="category-archived" type="checkbox" checked={!!draft.is_archived} onChange={e=>setDraft({...draft,is_archived:e.target.checked})}/><Label for="category-archived" check>Arşivle (yeni ürün seçiminden kaldır)</Label></div>
        <div className="d-flex justify-content-end gap-2"><Button type="button" color="light" onClick={()=>setDraft(null)}>Vazgeç</Button><Button type="submit" color="primary">{busy?'Kaydediliyor…':'Kaydet'}</Button></div>
      </fieldset></Form>}
    </ModalBody></Modal>
    <Modal isOpen={!!remove} toggle={()=>!busy && setRemove(null)}><ModalHeader>Kategori sil</ModalHeader><ModalBody>{formError && <Alert color="danger">{formError}</Alert>}<p>{remove?.brand_name} kategorisi silinsin mi? Ürünlerdeki kategori bağlantıları kaldırılır.</p><div className="d-flex justify-content-end gap-2"><Button color="light" disabled={busy} onClick={()=>setRemove(null)}>Vazgeç</Button><Button color="danger" disabled={busy} onClick={deleteCategory}>Sil</Button></div></ModalBody></Modal>
    {templateEdit && <TemplateEditor key={templateEdit.record?.id || templateEdit.category.id} pb={pb} {...templateEdit} onClose={()=>setTemplateEdit(null)} onSaved={saved=>{
      setTemplates(previous=>[...previous.filter(t=>t.id!==saved.id),saved].sort((a,b)=>a.title.localeCompare(b.title,'tr')));setTemplateEdit(null);setNotice('Şablon kaydedildi. Yeni ürünlerde kullanılabilir.');
    }}/>}
  </Container></div>;
}
