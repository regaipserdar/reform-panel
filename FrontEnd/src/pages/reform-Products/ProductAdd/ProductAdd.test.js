import React from 'react';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PocketBaseContext } from '../../../PocketBaseContext';
import ProductAdd from './index';

jest.mock('@ckeditor/ckeditor5-build-classic',()=>({}));
jest.mock('@ckeditor/ckeditor5-build-classic/build/translations/tr',()=>({}));
jest.mock('@ckeditor/ckeditor5-react',()=>({CKEditor:({data,onChange})=><textarea aria-label="Ürün açıklaması" value={data} onChange={event=>onChange(null,{getData:()=>event.target.value})}/>}));
jest.mock('react-toastify',()=>({toast:{success:jest.fn(),error:jest.fn(),warning:jest.fn()}}));
jest.mock('react-dropzone',()=>({children,onDrop})=>children({getRootProps:()=>({}),getInputProps:()=>({'aria-label':'Ürün görseli',type:'file',onChange:event=>onDrop([...event.target.files])}),isDragActive:false}));

function setup({rows=[],create=jest.fn().mockResolvedValue({id:'new-supplier',supplier_name:'Yeni Tedarikçi'}),list}={}) {
  const productCreate=jest.fn().mockResolvedValue({id:'product'});
  const getFullList=list || jest.fn().mockResolvedValue(rows);
  const categoryList=jest.fn().mockResolvedValue([{id:'pump',brand_name:'Yangın pompaları',code_prefix:'PMP',catalog_key:'pump',category_type:['Ürün']}]);
  const pb={authStore:{model:{id:'admin',role:'admin'}},collection:table=>table==='supplier'?{getFullList,create}:table==='category'?{getFullList:categoryList}:table==='product_templates'?{getFullList:jest.fn().mockResolvedValue([{id:'pump-main',category:'pump',title:'Yangın pompası',unit:'Adet',name_pattern:'Yangın pompası · {Marka} {Model}',spec_fields:['Marka','Model','Debi']}])}:{create:productCreate}};
  render(<MemoryRouter><PocketBaseContext.Provider value={pb}><ProductAdd/></PocketBaseContext.Provider></MemoryRouter>);
  return {create,productCreate,getFullList};
}
async function openQuickCreate() {
  const button=await screen.findByRole('button',{name:'Yeni tedarikçi ekle'});
  await waitFor(()=>expect(button).toBeEnabled()); fireEvent.click(button);
  return screen.findByRole('dialog',{name:'Yeni tedarikçi'});
}
const fill=(label,value)=>fireEvent.change(screen.getByLabelText(label),{target:{value}});

test('quick supplier creation preserves the product draft and file, then submits one supplier relation',async()=>{
  URL.createObjectURL=jest.fn().mockReturnValue('blob:product-test');
  const {create,productCreate}=setup();
  await waitFor(()=>expect(screen.getByRole('combobox',{name:'Ana kategori'})).toBeEnabled());
  fireEvent.keyDown(screen.getByRole('combobox',{name:'Ana kategori'}),{key:'ArrowDown'});fireEvent.keyDown(screen.getByRole('combobox',{name:'Ana kategori'}),{key:'Enter'});
  fill('Ürün Adı','Test pompası'); fill('Ürün Kodu','PMP-123'); fill('Ürün açıklaması','Teknik açıklama');
  fill('Stok Miktarı','3'); fill('KDV Oranı (%)','20');
  for(const [label,value] of [['Alış Fiyatı (KDV Hariç)','100'],['Alış Fiyatı (KDV Dahil)','120'],['Satış Fiyatı (KDV Hariç)','200'],['Satış Fiyatı (KDV Dahil)','240']])fill(label,value);
  const file=new File(['image'],'pompa.png',{type:'image/png'});
  fireEvent.change(screen.getByLabelText('Ürün görseli'),{target:{files:[file]}});
  await waitFor(()=>expect(screen.getByRole('combobox',{name:'Tedarikçi Seçin'})).toBeEnabled());
  fireEvent.change(screen.getByRole('combobox',{name:'Tedarikçi Seçin'}),{target:{value:'Yeni Tedarikçi'}});
  const dialog=await openQuickCreate();
  expect(within(dialog).getByLabelText(/Tedarikçi adı/)).toHaveValue('Yeni Tedarikçi');
  fireEvent.change(within(dialog).getByLabelText(/Tedarikçi adı/),{target:{value:' Yeni Tedarikçi '}});
  fireEvent.change(within(dialog).getByLabelText(/Telefon/),{target:{value:'0212 000 00 00'}});
  fireEvent.click(within(dialog).getByRole('button',{name:'Kaydet ve seç'}));
  await waitFor(()=>expect(create).toHaveBeenCalledWith({supplier_name:'Yeni Tedarikçi',contact_person:'',contact_phone:'0212 000 00 00',contact_email:''}));
  await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(productCreate).not.toHaveBeenCalled();
  expect(screen.getByText('Yeni Tedarikçi')).toBeVisible();
  expect(screen.getByLabelText('Ürün Adı')).toHaveValue('Test pompası');
  expect(screen.getByLabelText('Ürün açıklaması')).toHaveValue('Teknik açıklama');
  expect(screen.getByRole('img',{name:'pompa.png'})).toHaveAttribute('src','blob:product-test');
  fireEvent.click(screen.getByRole('button',{name:'Ürün Ekle'}));
  await waitFor(()=>expect(productCreate).toHaveBeenCalledTimes(1));
  const body=productCreate.mock.calls[0][0];
  expect(body.getAll('supplier')).toEqual(['new-supplier']); expect(body.get('product_code')).toBe('PMP-123');
  expect(body.get('description')).toBe('Teknik açıklama'); expect(body.get('picture').name).toBe('pompa.png');
});

test('quick supplier validation and failed save keep the entered values and prevent duplicate submits',async()=>{
  let reject;
  const create=jest.fn().mockImplementation(()=>new Promise((resolve,no)=>{reject=no;}));
  const {productCreate}=setup({create}); const dialog=await openQuickCreate();
  const form=dialog.querySelector('form');
  fireEvent.submit(form); expect(await within(dialog).findByRole('alert')).toHaveTextContent('Tedarikçi adını girin'); expect(create).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText(/Tedarikçi adı/),{target:{value:'Test Firma'}});
  fireEvent.change(within(dialog).getByLabelText(/E-posta/),{target:{value:'gecersiz'}});
  fireEvent.submit(form); expect(within(dialog).getByRole('alert')).toHaveTextContent('Geçerli bir e-posta'); expect(create).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText(/E-posta/),{target:{value:'iletisim@example.test'}});
  fireEvent.submit(form); fireEvent.submit(form);
  expect(create).toHaveBeenCalledTimes(1); expect(within(dialog).getByRole('button',{name:'Kaydediliyor…'})).toBeDisabled();
  await act(async()=>reject(new Error('Kayıt tamamlanamadı.')));
  expect(within(dialog).getByRole('alert')).toHaveTextContent('Kayıt tamamlanamadı');
  expect(within(dialog).getByLabelText(/Tedarikçi adı/)).toHaveValue('Test Firma');
  expect(within(dialog).getByLabelText(/E-posta/)).toHaveValue('iletisim@example.test');
  expect(productCreate).not.toHaveBeenCalled();
});

test('matching existing suppliers are selected without creating duplicates, and cancel preserves the product draft',async()=>{
  const {create}=setup({rows:[{id:'existing',supplier_name:'Işık Teknik'}]});
  fill('Ürün Adı','Taslak ürün');
  let dialog=await openQuickCreate();
  fireEvent.change(within(dialog).getByLabelText(/Tedarikçi adı/),{target:{value:' ışık   teknik '}});
  fireEvent.click(within(dialog).getByRole('button',{name:'Mevcut tedarikçiyi seç'}));
  await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(create).not.toHaveBeenCalled(); expect(screen.getByText('Işık Teknik')).toBeVisible();
  dialog=await openQuickCreate();
  fireEvent.change(within(dialog).getByLabelText(/Tedarikçi adı/),{target:{value:'Başka firma'}});
  fireEvent.click(within(dialog).getByRole('button',{name:'Vazgeç'}));
  await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(screen.getByLabelText('Ürün Adı')).toHaveValue('Taslak ürün'); expect(screen.getByText('Işık Teknik')).toBeVisible();
});

test('supplier load failure offers retry without losing the product draft',async()=>{
  const list=jest.fn().mockRejectedValueOnce(new Error('Bağlantı hatası')).mockResolvedValueOnce([]);
  setup({list}); fill('Ürün Adı','Taslak korunur');
  expect(await screen.findByRole('alert')).toHaveTextContent('Tedarikçi listesi yüklenemedi');
  expect(screen.getByRole('button',{name:'Yeni tedarikçi ekle'})).toBeDisabled();
  fireEvent.click(screen.getByRole('button',{name:'Yeniden dene'}));
  await waitFor(()=>expect(screen.getByRole('button',{name:'Yeni tedarikçi ekle'})).toBeEnabled());
  expect(screen.getByLabelText('Ürün Adı')).toHaveValue('Taslak korunur'); expect(list).toHaveBeenCalledTimes(2);
});

test('categorized products submit a blank automatic code, unit and structured technical fields',async()=>{
  const {productCreate}=setup();
  const category=await screen.findByRole('combobox',{name:'Ana kategori'});
  fireEvent.keyDown(category,{key:'ArrowDown'});fireEvent.keyDown(category,{key:'Enter'});
  const template=screen.getByRole('combobox',{name:'Ürün şablonu'});
  fireEvent.change(template,{target:{value:'Yangın pompası'}});fireEvent.keyDown(template,{key:'ArrowDown'});fireEvent.keyDown(template,{key:'Enter'});
  expect(screen.getByLabelText('Ürün Adı')).toHaveValue('Yangın pompası');
  expect(screen.getByLabelText('Ürün Kodu')).toHaveValue('');
  fill('Marka','Test marka');fill('Debi','Üretici değeri');fill('Stok Miktarı','0');fill('KDV Oranı (%)','20');
  for(const label of ['Alış Fiyatı (KDV Hariç)','Alış Fiyatı (KDV Dahil)','Satış Fiyatı (KDV Hariç)','Satış Fiyatı (KDV Dahil)'])fill(label,'0');
  fireEvent.click(screen.getByRole('button',{name:'Ürün Ekle'}));
  await waitFor(()=>expect(productCreate).toHaveBeenCalledTimes(1));
  const body=productCreate.mock.calls[0][0];
  expect(body.get('product_code')).toBe('');expect(body.get('primary_category')).toBe('pump');
  expect(body.get('catalog_template')).toBe('pump-main');expect(body.get('stock_type')).toBe('Adet');
  expect(JSON.parse(body.get('technical_specs'))).toEqual({Marka:'Test marka',Debi:'Üretici değeri'});
  expect(JSON.parse(body.get('category_relation'))).toEqual(['pump']);expect(body.has('category_prefix')).toBe(false);
});
