import React from 'react';
import {render,screen,fireEvent,waitFor,within,act} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {PocketBaseContext} from '../../PocketBaseContext';
import PurchaseHistory from './PurchaseHistory';
import PurchaseEditor from './PurchaseEditor';
import ActivityLog from '../ActivityLog';
const product={id:'p',product_name:'Duman dedektörü',product_code:'ALG-001',supplier:'s',stock_type:'Adet',stock_quantity:3,purchase_price_excl_vat:100,kdv_vat_rate:20,currency:'TL',updated:'v1'};
const receipt={id:'r',product_id:'p',supplier_id:'s',supplier_name:'A tedarikçi',purchased_on:'2026-07-01',created:'2026-12-30T10:00:00Z',actor_name:'Yönetici',quantity:2,unit_price:125,currency:'TRY',vat_rate:20,net_total:250,gross_total:300,add_to_stock:true,comparison:{difference:25,percent:25},previous_price:100,previous_date:'2026-01-01',voided_at:''};
const client=()=>({authStore:{model:{role:'admin'}},send:jest.fn().mockResolvedValue({items:[receipt],totalItems:1,totalPages:1}),collection:()=>({getFullList:jest.fn().mockResolvedValue([{id:'s',supplier_name:'A tedarikçi'}]),getOne:jest.fn().mockResolvedValue(product)})});
function renderHistory(pb=client(),props={}){render(<MemoryRouter><PocketBaseContext.Provider value={pb}><PurchaseHistory product={product} {...props}/></PocketBaseContext.Provider></MemoryRouter>);return pb;}
beforeAll(()=>Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:()=> 'e559a6d9-4bdd-42c3-9019-3cce4bd090d8'}}));
test('history displays same-supplier previous date, absolute and percentage price differences',async()=>{
 const pb=renderHistory();expect(await screen.findByText('A tedarikçi')).toBeVisible();expect(screen.getByText('+25%')).toBeVisible();expect(screen.getByText(/2026-01-01/)).toBeVisible();expect(screen.getByRole('link',{name:/tüm değişikliklerini/})).toHaveAttribute('href','/reform-activity?entity=p');
 pb.send.mockResolvedValueOnce({items:[{...receipt,net_price:100,gross_price:120,source:'baseline'}],totalItems:1,totalPages:1});fireEvent.click(screen.getByRole('tab',{name:'Ürün kartı fiyatları'}));expect(await screen.findByText(/eski fiyat tarihi bilinmiyor/)).toBeVisible();expect(pb.send).toHaveBeenLastCalledWith('/api/admin/products/p/prices',expect.anything());
});
test('purchase entry allows recording an earlier receipt without adding it to stock',async()=>{
 const pb=client(),saved=jest.fn();pb.send.mockResolvedValue({product:{...product,stock_quantity:3}});render(<PurchaseEditor pb={pb} product={product} onClose={jest.fn()} onSaved={saved}/>);
 await screen.findByText('A tedarikçi');fireEvent.change(screen.getByLabelText('Alım tarihi'),{target:{value:'2026-07-01'}});fireEvent.change(screen.getByLabelText(/Miktar/),{target:{value:'2'}});fireEvent.change(screen.getByLabelText('Birim alış fiyatı (KDV hariç)'),{target:{value:'125'}});fireEvent.click(screen.getByLabelText('Bu alımı stoğa ekle'));fireEvent.change(screen.getByLabelText('Fatura / belge numarası'),{target:{value:'F-25'}});
 fireEvent.click(screen.getByRole('button',{name:'Alımı kaydet'}));await waitFor(()=>expect(saved).toHaveBeenCalled());expect(pb.send).toHaveBeenCalledWith('/api/admin/products/p/purchases',expect.objectContaining({method:'POST',body:expect.objectContaining({supplier_id:'s',purchased_on:'2026-07-01',quantity:2,unit_price:125,currency:'TRY',vat_rate:20,add_to_stock:false,reference:'F-25',expectedUpdated:'v1'})}));
});
test('uncertain receipt retries retain the operation identity and lock the draft',async()=>{
 const pb=client(),saved=jest.fn();let reject;pb.send.mockImplementationOnce(()=>new Promise((resolve,no)=>{reject=no;}));render(<PurchaseEditor pb={pb} product={product} onClose={jest.fn()} onSaved={saved}/>);await screen.findByText('A tedarikçi');fireEvent.change(screen.getByLabelText(/Miktar/),{target:{value:'2'}});
 fireEvent.submit(document.querySelector('.purchase-dialog form'));fireEvent.submit(document.querySelector('.purchase-dialog form'));expect(pb.send).toHaveBeenCalledTimes(1);const body=pb.send.mock.calls[0][1].body;
 await act(async()=>reject(Object.assign(Error('Yanıt yok'),{status:0})));expect(screen.getByLabelText(/Miktar/)).toBeDisabled();pb.send.mockResolvedValueOnce({product:{...product,stock_quantity:5},repeated:true});fireEvent.click(screen.getByRole('button',{name:'Aynı işlemi kontrol et'}));await waitFor(()=>expect(saved).toHaveBeenCalled());expect(pb.send.mock.calls[1][1].body).toEqual(body);
});
test('voiding requires an explanation and sends a reviewed reversal without deleting history',async()=>{
 const pb=renderHistory(),changed=jest.fn();await screen.findByText('A tedarikçi');fireEvent.click(screen.getByRole('button',{name:'İptal et'}));const dialog=within(screen.getByRole('dialog'));expect(dialog.getByRole('button',{name:'İptali kaydet'})).toBeDisabled();fireEvent.change(dialog.getByLabelText('İptal nedeni'),{target:{value:'Fiyat yanlış girilmiş'}});pb.send.mockResolvedValueOnce({product:{...product,stock_quantity:1}});fireEvent.click(dialog.getByRole('button',{name:'İptali kaydet'}));await waitFor(()=>expect(pb.send).toHaveBeenCalledWith('/api/admin/products/p/purchases/r/void',expect.objectContaining({body:{reason:'Fiyat yanlış girilmiş',expectedUpdated:'v1'}})));await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
test('non-admin users cannot see purchase management or request its history',()=>{
 const pb=client();pb.authStore.model={role:'operator',permissions:{products:'write'}};renderHistory(pb);expect(screen.queryByRole('button',{name:'Satın alma kaydet'})).not.toBeInTheDocument();expect(pb.send).not.toHaveBeenCalled();
});
test('admin activity renders before/after fields and applies module/date filters',async()=>{
 const pb=client();pb.send.mockResolvedValue({items:[{id:'a',actor_name:'Yönetici',action:'products.update',entity_id:'p',created:receipt.created,details:{title:'Duman dedektörü',changes:[{field:'purchase_price_excl_vat',previousValue:100,newValue:125}]}}],totalItems:1,totalPages:1});
 render(<MemoryRouter initialEntries={['/reform-activity?entity=p']}><PocketBaseContext.Provider value={pb}><ActivityLog/></PocketBaseContext.Provider></MemoryRouter>);await screen.findByText('Duman dedektörü');fireEvent.click(screen.getByText('1 alan değişikliği'));expect(screen.getByText('Alış fiyatı (KDV hariç)')).toBeVisible();expect(screen.getByText('100',{exact:true})).toBeVisible();expect(screen.getByText('125',{exact:true})).toBeVisible();
 fireEvent.change(screen.getByLabelText('Modül'),{target:{value:'products'}});fireEvent.change(screen.getByLabelText('Başlangıç tarihi'),{target:{value:'2026-01-01'}});fireEvent.click(screen.getByRole('button',{name:'Filtrele'}));await waitFor(()=>expect(pb.send).toHaveBeenLastCalledWith('/api/admin/activity',{query:expect.objectContaining({entity:'p',group:'products',from:'2026-01-01',page:1})}));await screen.findByText('Duman dedektörü');
});
