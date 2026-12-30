import React,{useEffect,useId,useRef,useState} from 'react';
import {Modal,ModalHeader,ModalBody} from 'reactstrap';
import Decimal from 'decimal.js';
import {mayRead,mayWrite,optionalList} from '../../access';
import CreateOptionSelect from './CreateOptionSelect';
import ProductCatalogFields from '../../pages/reform-Products/catalog/ProductCatalogFields';
import SupplierQuickCreate from '../../pages/reform-Products/ProductAdd/SupplierQuickCreate';
import './quick-create.css';

export const quickKinds={
 customers:{module:'customers',name:'name',title:'Yeni müşteri',action:'Yeni müşteri ekle',nameLabel:'Müşteri adı'},
 supplier:{module:'suppliers',name:'supplier_name',title:'Yeni tedarikçi',action:'Yeni tedarikçi ekle',nameLabel:'Tedarikçi adı'},
 products:{module:'products',name:'product_name',title:'Yeni ürün',action:'Yeni ürün ekle',nameLabel:'Ürün adı'},
 services:{module:'calendar',name:'name',title:'Yeni hizmet',action:'Yeni hizmet ekle',nameLabel:'Hizmet adı'},
};
export const recordOption=(kind,record)=>({value:record.id,label:record[quickKinds[kind].name],record});
const normalized=value=>String(value || '').trim().replace(/\s+/g,' ').toLocaleLowerCase('tr-TR');

export default function QuickCreateDialog(props){
 if(!mayWrite(props.pb,quickKinds[props.kind].module))return null;
 if(props.kind==='supplier')return <SupplierQuickCreate {...props} depth={props.depth || 0}/>;
 return <RecordDialog {...props}/>;
}
function RecordDialog({pb,kind,initialName='',options=[],onClose,onSaved,depth=0}){
 const config=quickKinds[kind],id=useId(),nameInput=useRef(null),guard=useRef(false);
 const [values,setValues]=useState(()=>kind==='products'?{product_name:initialName,product_code:'',primary_category:'',category_prefix:'',category_relation:[],catalog_template:'',technical_specs:{},stock_type:'',stock_quantity:0,currency:'TL',kdv_vat_rate:20,purchase_price_excl_vat:'',sales_price_excl_vat:'',supplier:''}:kind==='customers'?{name:initialName,kurumsallik:'kurumsal',customer_address:''}:{name:initialName,description:'',price:0,status:true});
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[suppliers,setSuppliers]=useState([]),[supplierLoading,setSupplierLoading]=useState(false),[supplierError,setSupplierError]=useState(''),[supplierAttempt,setSupplierAttempt]=useState(0),[newSupplier,setNewSupplier]=useState(null);
 useEffect(()=>{if(kind!=='products' || !mayRead(pb,'suppliers'))return;let active=true;setSupplierLoading(true);setSupplierError('');optionalList(pb,'supplier',{sort:'supplier_name'}).then(rows=>{if(active)setSuppliers(rows.map(row=>recordOption('supplier',row)));}).catch(e=>{if(active)setSupplierError(e.message);}).finally(()=>{if(active)setSupplierLoading(false);});return()=>{active=false;};},[pb,kind,supplierAttempt]);
 const set=(key,value)=>setValues(old=>({...old,[key]:value}));
 const matches=options.filter(option=>normalized(option.label)===normalized(values[config.name]) && normalized(option.label));
 const field=(key,label,type='text',extra={})=><label className="quick-create-field" htmlFor={id+'-'+key}>{label}<input id={id+'-'+key} className="form-control" type={type} value={values[key]} maxLength={type==='text'?200:undefined} min={type==='number'?0:undefined} step={type==='number'?'any':undefined} onChange={e=>set(key,e.target.value)} {...extra}/></label>;
 async function save(event){
  event.preventDefault();event.stopPropagation();if(guard.current || !mayWrite(pb,config.module))return;setError('');
  const body={...values,[config.name]:values[config.name].trim()};
  if(!body[config.name])return setError(config.nameLabel+' girin.');
  if(body[config.name].length>200)return setError('Ad en fazla 200 karakter olmalı.');
  if(kind==='products'){
   if(!body.primary_category)return setError('Ana kategori seçin.');
   if(!body.category_prefix && !body.product_code.trim())return setError('Ürün kodunu girin.');
   if(!body.stock_type)return setError('Stok birimini seçin.');
   for(const key of ['stock_quantity','kdv_vat_rate','purchase_price_excl_vat','sales_price_excl_vat']){
    if(body[key]==='' || !Number.isFinite(Number(body[key])) || Number(body[key])<0 || Number(body[key])>(key==='kdv_vat_rate'?100:1e9))return setError('Stok, KDV ve fiyat alanlarına geçerli bir sayı girin. Ücretsiz kalem için 0 kullanın.');
    body[key]=Number(body[key]);
   }
   body.purchase_price_incl_vat=new Decimal(body.purchase_price_excl_vat).times(new Decimal(body.kdv_vat_rate).div(100).plus(1)).toDecimalPlaces(2).toNumber();
   body.sales_price_incl_vat=new Decimal(body.sales_price_excl_vat).times(new Decimal(body.kdv_vat_rate).div(100).plus(1)).toDecimalPlaces(2).toNumber();
   body.product_code=body.product_code.trim();delete body.category_prefix;
  }
  if(kind==='services'){if(body.price==='' || !Number.isFinite(Number(body.price)) || Number(body.price)<0 || Number(body.price)>1e9)return setError('Hizmet fiyatını geçerli bir sayı olarak girin.');body.price=Number(body.price);}
  guard.current=true;setBusy(true);
  try{const record=await pb.collection(kind).create(body);onSaved(record,true);}catch(e){setError(e.message || 'Kayıt oluşturulamadı.');}finally{guard.current=false;setBusy(false);}
 }
 async function chooseExisting(option){
  if(guard.current)return;guard.current=true;setBusy(true);setError('');
  try{const record=option.record || await pb.collection(kind).getOne(option.value);onSaved(record,false);}catch(e){setError(e.message);}finally{guard.current=false;setBusy(false);}
 }
 const locked=busy || newSupplier!==null;
 return <><Modal isOpen centered size={kind==='products'?'lg':'md'} className="record-quick-modal" labelledBy={id+'-title'} zIndex={1200+depth*20} toggle={locked?undefined:onClose} keyboard={!locked} backdrop={locked?'static':true} onOpened={()=>nameInput.current?.focus()}>
  <ModalHeader id={id+'-title'} toggle={locked?undefined:onClose}>{config.title}</ModalHeader><ModalBody>
   <p className="quick-create-help">Kaydedilen kayıt listeye eklenir ve seçilir. Açık formunuz korunur. Bu formu kapatmak ana formu kaydetmez.</p>
   {error && <div role="alert" className="alert alert-danger">{error}</div>}
   <form onSubmit={save} noValidate><fieldset disabled={locked}>
    {field(config.name,config.nameLabel,'text',{ref:nameInput,required:true})}
    {!!matches.length && <div className="quick-create-existing" role="status">Bu isimde kayıt var. İsterseniz mevcut kaydı seçin:{matches.map(option=><button type="button" className="btn btn-link btn-sm" key={option.value} onClick={()=>chooseExisting(option)}>Mevcut kaydı seç: {option.label}{option.record?.product_code?' · '+option.record.product_code:''}</button>)}</div>}
    {kind==='customers' && <><label className="quick-create-field" htmlFor={id+'-type'}>Müşteri türü<select id={id+'-type'} className="form-select" value={values.kurumsallik} onChange={e=>set('kurumsallik',e.target.value)}><option value="kurumsal">Kurumsal</option><option value="bireysel">Bireysel</option></select></label><label className="quick-create-field" htmlFor={id+'-address'}>Adres (isteğe bağlı)<textarea id={id+'-address'} className="form-control" rows={3} maxLength={2000} value={values.customer_address} onChange={e=>set('customer_address',e.target.value)}/></label></>}
    {kind==='services' && <>{field('price','Hizmet fiyatı','number')}<label className="quick-create-field" htmlFor={id+'-description'}>Açıklama (isteğe bağlı)<textarea id={id+'-description'} className="form-control" maxLength={3000} rows={3} value={values.description} onChange={e=>set('description',e.target.value)}/></label></>}
    {kind==='products' && <><ProductCatalogFields pb={pb} value={values} onChange={setValues}/><div className="quick-create-grid">{field('product_code','Ürün kodu','text',{maxLength:100,placeholder:values.category_prefix?'Boş bırakın: '+values.category_prefix+'-… otomatik':'Ürün kodu'})}{field('stock_quantity','Başlangıç stoğu','number')}{field('purchase_price_excl_vat','Alış fiyatı (KDV hariç)','number')}{field('sales_price_excl_vat','Satış fiyatı (KDV hariç)','number')}{field('kdv_vat_rate','KDV oranı (%)','number',{max:100})}<label className="quick-create-field" htmlFor={id+'-currency'}>Para birimi<select id={id+'-currency'} className="form-select" value={values.currency} onChange={e=>set('currency',e.target.value)}>{['TL','USD','EUR','GBP','YEN'].map(c=><option key={c}>{c}</option>)}</select></label></div>
     <p className="quick-create-help">KDV dahil fiyatlar otomatik hesaplanır. Başlangıç stoğu envantere işlenir.</p>
     <label className="quick-create-field" htmlFor={id+'-supplier'}>Tedarikçi (isteğe bağlı)</label><CreateOptionSelect inputId={id+'-supplier'} isClearable isLoading={supplierLoading} isDisabled={!mayRead(pb,'suppliers') || supplierLoading || locked} options={suppliers} value={suppliers.find(o=>o.value===values.supplier) || null} onChange={option=>set('supplier',option?.value || '')} createLabel="Yeni tedarikçi ekle" onCreate={mayWrite(pb,'suppliers') && !supplierError?setNewSupplier:undefined}/>
     {supplierError && <p className="text-danger" role="alert">Tedarikçiler yüklenemedi. <button type="button" className="btn btn-link" onClick={()=>setSupplierAttempt(n=>n+1)}>Yeniden dene</button></p>}
    </>}
    <div className="quick-create-actions"><button type="button" className="btn btn-light" onClick={onClose}>Vazgeç</button><button type="submit" className="btn btn-primary">{busy?'Kaydediliyor…':matches.length?'Yeni kayıt olarak ekle':'Kaydet ve seç'}</button></div>
   </fieldset></form>
  </ModalBody></Modal>
  {newSupplier!==null && <QuickCreateDialog kind="supplier" pb={pb} depth={depth+1} initialName={newSupplier} options={suppliers} onClose={()=>setNewSupplier(null)} onSaved={record=>{const option=recordOption('supplier',record);setSuppliers(old=>[...old.filter(s=>s.value!==record.id),option]);set('supplier',record.id);setNewSupplier(null);}}/>}
 </>;
}
