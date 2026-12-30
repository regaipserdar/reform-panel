import React,{useState} from 'react';
import {render,screen,fireEvent,within,waitFor,act} from '@testing-library/react';
import QuickCreateSelect from './QuickCreateSelect';
import QuickCreateDialog from './QuickCreateDialog';
import EditEventModal from '../../pages/reform-Calendar/EditEventModal';
import GetCustomerInfo from '../../pages/reform-Invoices/InvoiceDetail/GetCustomerInfo';
import GetProducts from '../../pages/reform-Invoices/InvoiceDetail/GetProducts';
import {PocketBaseContext} from '../../PocketBaseContext';
jest.mock('react-flatpickr',()=>({value})=><input aria-label="Tarihler" readOnly value={value.map(d=>new Date(d).toISOString()).join(' / ')}/>);
const rows={
 customers:[{id:'old',name:'Mevcut müşteri'}],
 products:[{id:'p0',product_name:'Eski ürün',product_code:'OLD-1',currency:'TL',sales_price_incl_vat:12}],
 services:[],invoices:[],supplier:[],
 category:[{id:'alarm',brand_name:'Algılama',code_prefix:'ALG',category_type:['Ürün']}],product_templates:[],
};
function client(overrides={}){
 const collections=Object.fromEntries(Object.entries(rows).map(([table,items])=>[table,{getFullList:jest.fn().mockResolvedValue(items),getOne:jest.fn().mockImplementation(async id=>items.find(row=>row.id===id)),create:jest.fn().mockImplementation(async body=>({...body,id:'new-'+table,product_code:body.product_code || (table==='products'?'ALG-00001':undefined)})),update:jest.fn().mockResolvedValue({})}]));
 collections.events={update:jest.fn().mockResolvedValue({}),create:jest.fn()};
 Object.assign(collections,overrides);
 return {authStore:{model:{role:'admin',id:'admin'}},collection:name=>collections[name],collections};
}
async function open(label,action,name=''){
 const select=screen.getByRole('combobox',{name:label,exact:true});
 if(name)fireEvent.change(select,{target:{value:name}});
 fireEvent.keyDown(select,{key:'ArrowDown'});
 const option=await screen.findByRole('option',{name:new RegExp(action)});await act(async()=>fireEvent.click(option));
}
const change=(scope,label,value)=>fireEvent.change(scope.getByLabelText(label),{target:{value}});
function Selection({pb,kind='customers',multi=false,onChange=()=>{},onSubmit=()=>{}}){
 const [value,setValue]=useState(multi?[{value:'old',label:'Mevcut müşteri'}]:null);
 return <form onSubmit={event=>{event.preventDefault();onSubmit();}}><label htmlFor="test-select">Kayıt</label><QuickCreateSelect pb={pb} kind={kind} inputId="test-select" isMulti={multi} options={kind==='customers'?[{value:'old',label:'Mevcut müşteri'}]:[]} value={value} onChange={next=>{setValue(next);onChange(next);}}/></form>;
}
test('calendar quick customer preserves the edited title, dates and prior relation without submitting the event',async()=>{
 const pb=client(),event={id:'event',title:'İlk başlık',event_type:['Bakım'],start:new Date('2027-01-03T10:00:00Z'),end:new Date('2027-01-03T11:00:00Z'),customer_id:['old'],updated:'e1'};
 render(<EditEventModal isOpen pb={pb} selectedEvent={event} toggle={jest.fn()} onEventUpdated={jest.fn()}/>);
 await waitFor(()=>expect(screen.getByRole('button',{name:'Düzenle',exact:true})).toBeEnabled());
 fireEvent.click(screen.getByRole('button',{name:'Düzenle',exact:true}));
 await screen.findByLabelText('Etkinlik Adı');change(screen,'Etkinlik Adı','Kaybolmayan taslak');
 await screen.findByText('Mevcut müşteri');
 await open('Müşteriler','Yeni müşteri ekle','Yeni tesis');
 const dialog=await screen.findByRole('dialog',{name:'Yeni müşteri'});
 expect(within(dialog).getByLabelText('Müşteri adı')).toHaveValue('Yeni tesis');
 change(within(dialog),'Adres (isteğe bağlı)','İstanbul');
 fireEvent.click(within(dialog).getByRole('button',{name:'Kaydet ve seç'}));
 await waitFor(()=>expect(screen.queryByRole('dialog',{name:'Yeni müşteri'})).not.toBeInTheDocument());
 expect(pb.collections.events.update).not.toHaveBeenCalled();expect(screen.getByLabelText('Etkinlik Adı')).toHaveValue('Kaybolmayan taslak');
 expect(screen.getByLabelText('Tarihler')).toHaveValue('2027-01-03T10:00:00.000Z / 2027-01-03T11:00:00.000Z');
 expect(screen.getByText('Yeni tesis')).toBeVisible();expect(screen.getByText('Mevcut müşteri')).toBeVisible();
 fireEvent.click(screen.getByRole('button',{name:'Değişiklikleri Kaydet'}));
 await waitFor(()=>expect(pb.collections.events.update).toHaveBeenCalledWith('event',expect.objectContaining({title:'Kaybolmayan taslak',customer_id:['old','new-customers'],expectedUpdated:'e1'})));
});
test('cancelling quick create preserves multi selection; matching records can be reused without POST',async()=>{
 const pb=client(),selected=jest.fn();render(<Selection pb={pb} multi onChange={selected}/>);
 await open('Kayıt','Yeni müşteri ekle');let dialog=await screen.findByRole('dialog',{name:'Yeni müşteri'});
 change(within(dialog),'Müşteri adı','İptal edilen');fireEvent.click(within(dialog).getByRole('button',{name:'Vazgeç'}));
 await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());expect(selected).not.toHaveBeenCalled();expect(pb.collections.customers.create).not.toHaveBeenCalled();
 await open('Kayıt','Yeni müşteri ekle','mevcut müşteri');dialog=await screen.findByRole('dialog',{name:'Yeni müşteri'});
 fireEvent.click(within(dialog).getByRole('button',{name:'Mevcut kaydı seç: Mevcut müşteri'}));
 await waitFor(()=>expect(selected).toHaveBeenCalled());expect(selected.mock.calls[0][0]).toHaveLength(1);expect(pb.collections.customers.create).not.toHaveBeenCalled();
});
test('read permission alone never exposes create in a searchable dropdown',async()=>{
 const pb=client();pb.authStore.model={role:'operator',permissions:{customers:'read'}};
 render(<Selection pb={pb}/>);fireEvent.keyDown(screen.getByRole('combobox',{name:'Kayıt'}),{key:'ArrowDown'});
 expect(screen.queryByRole('option',{name:/Yeni müşteri/})).not.toBeInTheDocument();expect(screen.getByRole('option',{name:'Mevcut müşteri'})).toBeVisible();
});
test('failed creation retains data, suppresses duplicate submit and never submits the parent form',async()=>{
 const pb=client(),parent=jest.fn();let reject;pb.collections.customers.create.mockImplementation(()=>new Promise((resolve,no)=>{reject=no;}));
 render(<Selection pb={pb} onSubmit={parent}/>);await open('Kayıt','Yeni müşteri ekle','Deneme');
 const dialog=await screen.findByRole('dialog',{name:'Yeni müşteri'}),form=dialog.querySelector('form');
 fireEvent.submit(form);fireEvent.submit(form);expect(pb.collections.customers.create).toHaveBeenCalledTimes(1);expect(parent).not.toHaveBeenCalled();
 await act(async()=>reject(Error('Bağlantı hatası')));
 expect(within(dialog).getByRole('alert')).toHaveTextContent('Bağlantı hatası');expect(within(dialog).getByLabelText('Müşteri adı')).toHaveValue('Deneme');
});
test('quick product creates its supplier inline, uses the category prefix and calculates VAT without premature product save',async()=>{
 const pb=client(),selected=jest.fn(),parent=jest.fn();render(<Selection pb={pb} kind="products" onChange={selected} onSubmit={parent}/>);
 await open('Kayıt','Yeni ürün ekle','Yeni dedektör');const dialog=await screen.findByRole('dialog',{name:'Yeni ürün'});
 const category=within(dialog).getByRole('combobox',{name:'Ana kategori'});await waitFor(()=>expect(category).toBeEnabled());
 fireEvent.keyDown(category,{key:'ArrowDown'});fireEvent.keyDown(category,{key:'Enter'});
 const unit=within(dialog).getByRole('combobox',{name:'Stok birimi'});fireEvent.keyDown(unit,{key:'ArrowDown'});fireEvent.keyDown(unit,{key:'Enter'});
 change(within(dialog),'Alış fiyatı (KDV hariç)','100.25');change(within(dialog),'Satış fiyatı (KDV hariç)','200');change(within(dialog),'Başlangıç stoğu','3');
 const supplier=within(dialog).getByRole('combobox',{name:'Tedarikçi (isteğe bağlı)'});await waitFor(()=>expect(supplier).toBeEnabled());
 await open('Tedarikçi (isteğe bağlı)','Yeni tedarikçi ekle','Yeni firma');
 const supplierDialog=await screen.findByRole('dialog',{name:'Yeni tedarikçi'});fireEvent.click(within(supplierDialog).getByRole('button',{name:'Kaydet ve seç'}));
 await waitFor(()=>expect(screen.queryByRole('dialog',{name:'Yeni tedarikçi'})).not.toBeInTheDocument());
 expect(pb.collections.products.create).not.toHaveBeenCalled();expect(parent).not.toHaveBeenCalled();expect(within(dialog).getByLabelText('Ürün adı')).toHaveValue('Yeni dedektör');
 fireEvent.click(within(dialog).getByRole('button',{name:'Kaydet ve seç'}));
 await waitFor(()=>expect(pb.collections.products.create).toHaveBeenCalledWith(expect.objectContaining({product_name:'Yeni dedektör',product_code:'',primary_category:'alarm',category_relation:['alarm'],supplier:'new-supplier',stock_quantity:3,kdv_vat_rate:20,purchase_price_excl_vat:100.25,purchase_price_incl_vat:120.3,sales_price_incl_vat:240})));
 expect(pb.collections.products.create.mock.calls[0][0]).not.toHaveProperty('category_prefix');expect(selected).toHaveBeenCalledWith(expect.objectContaining({value:'new-products',label:'Yeni dedektör'}));expect(parent).not.toHaveBeenCalled();
});
test('service quick create requires a name and accepts a basic description and price',async()=>{
 const pb=client(),saved=jest.fn();render(<QuickCreateDialog pb={pb} kind="services" onClose={jest.fn()} onSaved={saved}/>);
 const dialog=screen.getByRole('dialog',{name:'Yeni hizmet'});fireEvent.submit(dialog.querySelector('form'));expect(pb.collections.services.create).not.toHaveBeenCalled();
 change(within(dialog),'Hizmet adı','Devreye alma');change(within(dialog),'Hizmet fiyatı','1250');change(within(dialog),'Açıklama (isteğe bağlı)','Saha kontrolü');
 fireEvent.click(within(dialog).getByRole('button',{name:'Kaydet ve seç'}));await waitFor(()=>expect(saved).toHaveBeenCalledWith(expect.objectContaining({name:'Devreye alma',price:1250,status:true}),true));
});
test('quote customer picker can create and select without navigating away',async()=>{
 const pb=client(),selected=jest.fn();render(<PocketBaseContext.Provider value={pb}><GetCustomerInfo value={null} onChange={selected}/></PocketBaseContext.Provider>);
 fireEvent.click(screen.getByRole('button',{name:'Müşteri seç'}));const add=await screen.findByRole('button',{name:'+ Yeni müşteri ekle'});await waitFor(()=>expect(add).toBeEnabled());fireEvent.click(add);
 const dialog=await screen.findByRole('dialog',{name:'Yeni müşteri'});change(within(dialog),'Müşteri adı','Teklif müşterisi');fireEvent.click(within(dialog).getByRole('button',{name:'Kaydet ve seç'}));
 await waitFor(()=>expect(selected).toHaveBeenCalledWith(expect.objectContaining({id:'new-customers',name:'Teklif müşterisi',selectedContacts:[]})));
});
test('new product selection in a quote uses its saved VAT-inclusive sale price and keeps existing lines',async()=>{
 const pb=client(),update=jest.fn();const product={id:'new-product',product_name:'Yeni panel',product_code:'ALG-00002',currency:'TL',sales_price_incl_vat:240,stock_type:'Adet'};
 pb.collections.products.create.mockResolvedValue(product);
 render(<PocketBaseContext.Provider value={pb}><GetProducts draft={{products:[{id:'existing',product_name:'Kayıtlı satır',quantity:1,unitPrice:10,currency:'TRY'}],currency:'TRY',rates:null}} update={update} pricing={{locked:false,totals:{TRY:10}}}/></PocketBaseContext.Provider>);
 fireEvent.click(screen.getByRole('button',{name:'Ürün ekle'}));const add=await screen.findByRole('button',{name:'+ Yeni ürün kartı ekle'});await waitFor(()=>expect(add).toBeEnabled());fireEvent.click(add);
 const dialog=await screen.findByRole('dialog',{name:'Yeni ürün'});change(within(dialog),'Ürün adı','Yeni panel');
 const category=within(dialog).getByRole('combobox',{name:'Ana kategori'});await waitFor(()=>expect(category).toBeEnabled());fireEvent.keyDown(category,{key:'ArrowDown'});fireEvent.keyDown(category,{key:'Enter'});
 const unit=within(dialog).getByRole('combobox',{name:'Stok birimi'});fireEvent.keyDown(unit,{key:'ArrowDown'});fireEvent.keyDown(unit,{key:'Enter'});
 change(within(dialog),'Alış fiyatı (KDV hariç)','100');change(within(dialog),'Satış fiyatı (KDV hariç)','200');fireEvent.click(within(dialog).getByRole('button',{name:'Kaydet ve seç'}));
 await waitFor(()=>expect(update).toHaveBeenCalled());const added=update.mock.calls[0][0].products;expect(added[0].id).toBe('existing');expect(added[1]).toEqual(expect.objectContaining({id:'new-product',unitPrice:240,currency:'TRY',quantity:1}));
});
