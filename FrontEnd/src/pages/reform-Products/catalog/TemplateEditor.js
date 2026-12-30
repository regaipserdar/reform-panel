import React,{useRef,useState} from 'react';
import {Alert,Button,Form,Input,Label,Modal,ModalBody,ModalHeader} from 'reactstrap';
import Select from '../../../Components/Common/TurkishSelect';
import {templateUnits,validateTemplate,templateName} from '../../../domain/catalog.mjs';

export default function TemplateEditor({pb,category,record,onClose,onSaved}) {
  const [draft,setDraft]=useState(record?{...record,lines:record.spec_fields.join('\n')}:{category:category.id,title:'',unit:category.category_type.includes('Ürün')?'Adet':'İş',name_pattern:'',lines:'Marka\nModel',is_archived:false});
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const pending=useRef(false),nameInput=useRef(null);
  const close=()=>{if(!pending.current)onClose();};
  const fields=draft.lines.split('\n').map(s=>s.trim()).filter(Boolean);
  async function save(event){
    event.preventDefault();if(pending.current)return;
    const body={category:category.id,title:draft.title.trim(),unit:draft.unit,name_pattern:draft.name_pattern.trim(),spec_fields:fields,is_archived:draft.is_archived};
    try{validateTemplate(body);}catch(error){setError(error.message);return;}
    pending.current=true;setBusy(true);setError('');
    try {
      const saved=record?await pb.collection('product_templates').update(record.id,{...body,expectedUpdated:record.updated}):await pb.collection('product_templates').create(body);
      onSaved(saved);
    } catch(error){setError(error.message || 'Şablon kaydedilemedi.');}finally{pending.current=false;setBusy(false);}
  }
  return <Modal isOpen size="lg" toggle={close} labelledBy="template-editor-title" onOpened={()=>nameInput.current?.focus()}>
    <ModalHeader id="template-editor-title" toggle={close}>{record?'Şablonu düzenle':'Yeni şablon'}</ModalHeader><ModalBody>
      <p className="text-muted">{category.brand_name} · Değişiklikler yeni ürünlere uygulanır. Kayıtlı ürünlerin adı ve teknik bilgileri korunur.</p>
      <Form onSubmit={save}><fieldset disabled={busy}>{error && <Alert color="danger">{error}</Alert>}
        <Label for="template-title">Şablon adı / ürün türü</Label><Input innerRef={nameInput} id="template-title" value={draft.title} maxLength={160} onChange={e=>setDraft({...draft,title:e.target.value})} className="mb-3"/>
        <Label for="template-unit">Varsayılan birim</Label><Select inputId="template-unit" isDisabled={busy} options={templateUnits.map(unit=>({value:unit,label:unit}))} value={{value:draft.unit,label:draft.unit}} onChange={option=>setDraft({...draft,unit:option.value})}/>
        <Label for="template-fields" className="mt-3">Teknik alanlar (her satıra bir alan)</Label><Input type="textarea" id="template-fields" rows={7} value={draft.lines} onChange={e=>setDraft({...draft,lines:e.target.value})}/>
        <p className="small text-muted mt-1">{fields.length} / 40 alan. Listeden çıkarılan alanlar mevcut ürünlerden silinmez.</p>
        <Label for="template-pattern">Ürün adı kalıbı</Label><Input id="template-pattern" value={draft.name_pattern} maxLength={500} placeholder="Yangın dedektörü · {Marka} {Model}" onChange={e=>setDraft({...draft,name_pattern:e.target.value})}/>
        <p className="small text-muted mt-1">Alanları süslü parantezle yazın: {'{Marka}'}, {'{Model}'}. Alan adları yukarıdaki listeyle aynı olmalı.</p>
        <div className="catalog-code-note my-3"><span>Örnek:</span><strong>{templateName(draft.name_pattern,Object.fromEntries(fields.map(field=>[field,'Örnek '+field.toLocaleLowerCase('tr-TR')])) ) || 'Kalıp girin'}</strong></div>
        <div className="form-check my-3"><Input type="checkbox" id="template-archived" checked={!!draft.is_archived} onChange={e=>setDraft({...draft,is_archived:e.target.checked})}/><Label check for="template-archived">Şablonu arşivle (yeni seçimlerden kaldır)</Label></div>
        <div className="d-flex justify-content-end gap-2"><Button type="button" color="light" onClick={close}>Vazgeç</Button><Button type="submit" color="primary">{busy?'Kaydediliyor…':'Şablonu kaydet'}</Button></div>
      </fieldset></Form>
    </ModalBody></Modal>
}
