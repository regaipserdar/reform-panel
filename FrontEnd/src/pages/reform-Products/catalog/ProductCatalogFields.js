import React, { useEffect, useState } from 'react';
import { Alert, Button, Col, Input, Label, Row } from 'reactstrap';
import Select from '../../../Components/Common/TurkishSelect';
import { templateName, templateUnits } from '../../../domain/catalog.mjs';
import './catalog.css';

export default function ProductCatalogFields({pb,value,onChange,editing=false,initialTemplate=''}) {
  const [categories,setCategories]=useState([]);
  const [templates,setTemplates]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [attempt,setAttempt]=useState(0);
  const [initialized,setInitialized]=useState(false);
  useEffect(()=>{
    let active=true; setLoading(true); setError('');
    Promise.all([pb.collection('category').getFullList({sort:'brand_name'}),pb.collection('product_templates').getFullList({sort:'title'})])
      .then(([rows,records])=>{if(active){setCategories(rows.filter(row=>row.category_type?.includes('Ürün')));setTemplates(records.map(t=>({...t,key:t.id,fields:t.spec_fields,namePattern:t.name_pattern})));}})
      .catch(error=>{if(active)setError(error.message || 'Kategoriler yüklenemedi.');})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[pb,attempt]);
  useEffect(()=>{
    if(loading || error || initialized || !initialTemplate)return;
    setInitialized(true);
    const template=templates.find(t=>t.key===initialTemplate && !t.is_archived);
    const category=template && categories.find(c=>c.id===template.category && !c.is_archived);
    if(category && !value.primary_category)onChange({...value,primary_category:category.id,category_prefix:category.code_prefix,category_relation:[category.id],catalog_template:template.key,
      product_name:value.product_name || template.title,stock_type:value.stock_type || template.unit});
  },[loading,error,initialized,initialTemplate,categories,templates,value,onChange]);
  const category=categories.find(c=>c.id===value.primary_category);
  const available=templates.filter(t=>t.category===category?.id && (!t.is_archived || t.key===value.catalog_template));
  const template=available.find(t=>t.key===value.catalog_template);
  const specs=value.technical_specs || {};
  const fields=[...new Set([...(template?.fields || []),...Object.keys(specs)])];
  const options=categories.filter(c=>!c.is_archived || c.id===value.primary_category).map(c=>({value:c.id,label:c.brand_name+(c.code_prefix?' · '+c.code_prefix:'')+(c.is_archived?' (Arşiv)':'')}));
  return <section className="product-catalog-fields" aria-label="Ürün sınıflandırması">
    <div className="d-flex justify-content-between align-items-start gap-2 mb-3"><div><h4 className="card-title mb-1">Kategori ve ürün şablonu</h4>
      <p className="text-muted mb-0">Kategori kod önekini belirler. Şablonla teknik bilgileri düzenli tutun.</p></div><i className="ri-stack-line fs-22 text-primary" aria-hidden="true"/></div>
    {error && <Alert color="danger">Kategoriler yüklenemedi. {error} <Button size="sm" color="link" onClick={()=>setAttempt(n=>n+1)}>Kategorileri yeniden yükle</Button></Alert>}
    <Row>
      <Col md={6} className="mb-3"><Label for="primary-category">Ana kategori</Label><Select inputId="primary-category" options={options} isLoading={loading} isDisabled={loading || !!error}
        value={options.find(o=>o.value===value.primary_category) || null} onChange={option=>onChange({...value,primary_category:option?.value || '',category_prefix:categories.find(c=>c.id===option?.value)?.code_prefix || '',catalog_template:'',
          category_relation:[option.value,...(value.category_relation || []).filter(id=>id!==value.primary_category && id!==option.value)]})}/></Col>
      <Col md={6} className="mb-3"><Label for="catalog-template">Ürün şablonu</Label><Select inputId="catalog-template" isClearable isDisabled={!available.length}
        options={available.map(t=>({value:t.key,label:t.title}))} value={template?{value:template.key,label:template.title}:null}
        placeholder={category?'İsteğe bağlı şablon seçin…':'Önce kategori seçin…'} onChange={option=>{
          const next=available.find(t=>t.key===option?.value);
          onChange({...value,catalog_template:next?.key || '',product_name:value.product_name || next?.title || '',stock_type:value.stock_type || next?.unit || ''});
        }}/></Col>
    </Row>
    {category && <div className="catalog-code-note" role="status"><code>{category.code_prefix?category.code_prefix+'-00001':'Manuel kod'}</code>
      <span>{editing?'Kategori değişse de mevcut ürün kodu korunur.':category.code_prefix?'Kodu boş bırakırsanız sıradaki numara kaydederken atanır.':'Bu kategoride önek tanımlı değil. Ürün kodunu elle girin.'}</span></div>}
    {template && <p className="small text-muted mt-3 mb-2">Adlandırma kalıbı: <strong>{template.namePattern}</strong> <Button type="button" size="sm" color="link" onClick={()=>onChange({...value,product_name:templateName(template.namePattern,specs)})}>Adı kalıptan oluştur</Button></p>}
    <Row className="mt-3"><Col md={6} className="mb-3"><Label for="catalog-unit">Stok birimi</Label><Select inputId="catalog-unit"
      options={templateUnits.map(unit=>({value:unit,label:unit}))} value={value.stock_type?{value:value.stock_type,label:value.stock_type}:null}
      onChange={option=>onChange({...value,stock_type:option.value})}/></Col></Row>
    {!!fields.length && <><div className="d-flex justify-content-between mb-2"><h5 className="fs-14">Teknik bilgiler</h5><span className="small text-muted">Üretici bilgileriyle doldurun</span></div>
      <Row>{fields.map((field,index)=><Col md={6} key={field} className="mb-3"><Label for={'catalog-spec-'+index}>{field}</Label>
        <Input id={'catalog-spec-'+index} value={specs[field] || ''} maxLength={1000} placeholder="Belirtilmedi" onChange={event=>onChange({...value,technical_specs:{...specs,[field]:event.target.value}})}/></Col>)}</Row></>}
  </section>;
}
