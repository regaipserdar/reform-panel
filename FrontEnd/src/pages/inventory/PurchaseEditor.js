import React,{useEffect,useRef,useState} from 'react';
import {Modal,ModalHeader,ModalBody,ModalFooter} from 'reactstrap';
import QuickCreateSelect from '../../Components/Common/QuickCreateSelect';
import {purchaseAmounts,purchaseCurrencies} from '../../domain/purchases.mjs';
import {currencyCode,quantityText} from '../../domain/inventory.mjs';
import {money} from '../reform-Invoices/InvoiceDetail/quote.mjs';
export default function PurchaseEditor({pb,product,onClose,onSaved}){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'});
 const [values,setValues]=useState({purchased_on:today,quantity:'',unit_price:product.purchase_price_excl_vat || 0,currency:currencyCode(product.currency),vat_rate:product.kdv_vat_rate || 0,add_to_stock:true,reference:'',note:''});
 const [supplier,setSupplier]=useState(null),[options,setOptions]=useState([]),[loading,setLoading]=useState(true),[attempt,setAttempt]=useState(0),[loadError,setLoadError]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[uncertain,setUncertain]=useState(false);
 const guard=useRef(false),request=useRef(null),set=(key,value)=>{request.current=null;setValues(old=>({...old,[key]:value}));};
 useEffect(()=>{let active=true;setLoading(true);setLoadError('');pb.collection('supplier').getFullList({sort:'supplier_name'}).then(rows=>{if(active){const next=rows.map(r=>({value:r.id,label:r.supplier_name}));setOptions(next);setSupplier(old=>old || next.find(r=>r.value===product.supplier) || null);}}).catch(e=>{if(active)setLoadError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[pb,product.supplier,attempt]);
 let amounts,validation;try{if(values.quantity!=='')amounts=purchaseAmounts(values.quantity,values.unit_price,values.vat_rate);}catch(e){validation=e.message;}
 async function save(e){e.preventDefault();if(guard.current || !supplier || !amounts || loading || loadError)return;guard.current=true;setBusy(true);setError('');
  const body=request.current || {requestId:crypto.randomUUID(),expectedUpdated:product.updated,...values,supplier_id:supplier.value,quantity:Number(values.quantity),unit_price:Number(values.unit_price),vat_rate:Number(values.vat_rate)};request.current=body;
  try{const result=await pb.send(`/api/admin/products/${product.id}/purchases`,{method:'POST',body});onSaved(result.product);}catch(e){setError(e.message);const unknown=!e.status || e.status>=500;setUncertain(unknown);if(!unknown)request.current=null;}finally{guard.current=false;setBusy(false);}
 }
 return <Modal isOpen centered size="lg" zIndex={1200} className="inventory-dialog purchase-dialog" toggle={busy?undefined:onClose} backdrop={busy?'static':true} keyboard={!busy}><ModalHeader toggle={busy?undefined:onClose}>Satın alma kaydet</ModalHeader><form onSubmit={save}><ModalBody>
  <h5>{product.product_name}</h5><p className="text-muted">{product.product_code} · {product.stock_type || 'Birim belirtilmemiş'}</p>
  {error && <p role="alert" className="alert alert-danger">{error}</p>}{loadError && <p role="alert" className="alert alert-danger">{loadError} <button type="button" className="btn btn-link" onClick={()=>setAttempt(n=>n+1)}>Yeniden dene</button></p>}
  {uncertain && <p className="alert alert-info">Yanıt alınamadı. Aynı işlemi kontrol ederek tekrar deneyin; ikinci alım veya stok girişi oluşturulmaz.</p>}
  <fieldset disabled={busy || uncertain}><div className="purchase-fields">
   <div><label htmlFor="purchase-supplier">Tedarikçi</label><QuickCreateSelect pb={pb} kind="supplier" inputId="purchase-supplier" options={options} value={supplier} onChange={value=>{request.current=null;setSupplier(value);}} isDisabled={busy || uncertain || loading || Boolean(loadError)} placeholder="Tedarikçi seçin"/></div>
   <label>Alım tarihi<input className="form-control" type="date" required max={today} value={values.purchased_on} onChange={e=>set('purchased_on',e.target.value)}/></label>
   <label>Miktar ({product.stock_type || 'birim'})<input className="form-control" type="number" min="0.000001" max="1000000000" step="0.000001" required value={values.quantity} onChange={e=>set('quantity',e.target.value)}/></label>
   <label>Birim alış fiyatı (KDV hariç)<input className="form-control" type="number" min="0" max="1000000000" step="0.000001" required value={values.unit_price} onChange={e=>set('unit_price',e.target.value)}/></label>
   <label>Para birimi<select className="form-select" value={values.currency} onChange={e=>set('currency',e.target.value)}>{purchaseCurrencies.map(code=><option key={code}>{code}</option>)}</select></label>
   <label>KDV (%)<input className="form-control" type="number" min="0" max="100" step="0.01" required value={values.vat_rate} onChange={e=>set('vat_rate',e.target.value)}/></label>
   <label>Fatura / belge numarası<input className="form-control" maxLength={120} value={values.reference} onChange={e=>set('reference',e.target.value)}/></label>
   <label>Not<textarea className="form-control" rows={2} maxLength={1000} value={values.note} onChange={e=>set('note',e.target.value)}/></label>
  </div><label className="d-flex gap-2 mt-3 align-items-center"><input className="form-check-input" type="checkbox" checked={values.add_to_stock} onChange={e=>set('add_to_stock',e.target.checked)}/>Bu alımı stoğa ekle</label>
  <p className="form-text">Daha önce stoğa işlenmiş bir alımı kaydediyorsanız bu seçimi kapatın. {values.add_to_stock && amounts?`Mevcut stok ${quantityText(product.stock_quantity)} → ${quantityText(Number(product.stock_quantity)+Number(values.quantity))} ${product.stock_type}.`:''}</p></fieldset>
  {validation && <p role="alert" className="text-danger">{validation}</p>}{amounts && <div className="purchase-totals"><span>KDV hariç <strong>{money(amounts.net,values.currency)}</strong></span><span>KDV dahil <strong>{money(amounts.gross,values.currency)}</strong></span></div>}
  <p className="form-text mb-0">Alım fiyatı ve tedarikçi bu kayıtta saklanır. Ürün kartındaki güncel fiyatı veya muhasebedeki ödeme kayıtlarını değiştirmez.</p>
 </ModalBody><ModalFooter><button type="button" className="btn btn-light" disabled={busy} onClick={onClose}>Vazgeç</button><button className="btn btn-primary" disabled={busy || !supplier || !amounts || loading || Boolean(loadError) || !product.stock_type}>{busy?'Kaydediliyor…':uncertain?'Aynı işlemi kontrol et':'Alımı kaydet'}</button></ModalFooter></form></Modal>;
}
