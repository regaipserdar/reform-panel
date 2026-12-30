import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PocketBaseContext } from '../PocketBaseContext';
import Inventory from './Inventory';

const rows = [
  { id:'pump',product_name:'Pompa',product_code:'P-001',stock_quantity:10,minimum_stock:3,stock_type:'Adet',currency:'TL',purchase_price_excl_vat:100,category_relation:['a'],supplier:'s1',storage_location:'Raf A',updated:'2026-12-29T10:00:00Z',expand:{category_relation:[{id:'a',brand_name:'Mekanik'}],supplier:{supplier_name:'Tedarik A'}} },
  { id:'hose',product_name:'Hortum',product_code:'H-001',stock_quantity:2,minimum_stock:5,stock_type:'Metre',currency:'EUR',purchase_price_excl_vat:20,category_relation:['b'],supplier:'s2',updated:'2026-12-29T10:00:00Z',expand:{category_relation:[{id:'b',brand_name:'Yangın'}],supplier:{supplier_name:'Tedarik B'}} },
  { id:'valve',product_name:'Vana',product_code:'V-001',stock_quantity:0,minimum_stock:2,stock_type:'Adet',currency:'TL',purchase_price_excl_vat:50,category_relation:['a'],supplier:'s1',updated:'2026-12-29T10:00:00Z',expand:{category_relation:[{id:'a',brand_name:'Mekanik'}],supplier:{supplier_name:'Tedarik A'}} },
];
function setup(user={id:'admin',role:'admin'}) {
  const update=jest.fn().mockImplementation(async(id,body)=>({...rows.find((r)=>r.id===id),...body,updated:'2026-12-29T11:00:00Z'}));
  const send=jest.fn().mockResolvedValue({product:{...rows[0],stock_quantity:7,updated:'2026-12-29T11:00:00Z'}});
  const pb={authStore:{model:user},collection:()=>({getFullList:jest.fn().mockResolvedValue(rows),update}),send,files:{getUrl:()=>''}};
  render(<MemoryRouter><PocketBaseContext.Provider value={pb}><Inventory /></PocketBaseContext.Provider></MemoryRouter>);
  return {update,send};
}
beforeAll(()=>{Object.defineProperty(window,'crypto',{configurable:true,value:{randomUUID:()=> 'e559a6d9-4bdd-42c3-9019-3cce4bd090d8'}});});

test('critical filters, search and reset narrow actual inventory rows',async()=>{
  setup(); await screen.findByRole('button',{name:'Pompa stok işlemi'});
  fireEvent.click(screen.getByRole('button',{name:'Kritik 1',exact:true}));
  expect(screen.queryByRole('button',{name:'Pompa stok işlemi'})).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Hortum stok işlemi'})).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'Filtreleri temizle'}));
  fireEvent.change(screen.getByLabelText('Kategori filtresi'),{target:{value:'a'}});
  fireEvent.change(screen.getByRole('searchbox',{name:'Envanter ara'}),{target:{value:'Raf A'}});
  expect(screen.getByRole('button',{name:'Pompa stok işlemi'})).toBeVisible();
  expect(screen.queryByRole('button',{name:'Vana stok işlemi'})).not.toBeInTheDocument();
});

test('stock dialog rejects excessive exits and saves a valid exit with its reason',async()=>{
  const {send}=setup();
  fireEvent.click(await screen.findByRole('button',{name:'Pompa stok işlemi'}));
  const dialog=within(screen.getByRole('dialog'));
  fireEvent.click(dialog.getByRole('button',{name:'Çıkış',exact:true}));
  fireEvent.change(dialog.getByLabelText(/İşlem miktarı/),{target:{value:'11'}});
  expect(dialog.getByRole('alert')).toHaveTextContent('mevcut stoktan fazla');
  expect(dialog.getByRole('button',{name:'İşlemi kaydet'})).toBeDisabled();
  fireEvent.change(dialog.getByLabelText(/İşlem miktarı/),{target:{value:'3'}});
  fireEvent.change(dialog.getByLabelText('İşlem nedeni'),{target:{value:'Servis teslimatı'}});
  fireEvent.click(dialog.getByRole('button',{name:'İşlemi kaydet'}));
  await waitFor(()=>expect(send).toHaveBeenCalledWith('/api/inventory/pump/movements',expect.objectContaining({method:'POST',body:expect.objectContaining({kind:'out',quantity:3,reason:'Servis teslimatı',expectedUpdated:rows[0].updated})})));
  expect(await screen.findByText('Stok güncellendi ve hareket geçmişine kaydedildi.')).toBeVisible();
  const row=screen.getByRole('button',{name:'Pompa stok işlemi'}).closest('tr');
  expect(within(row).getByText('7',{exact:true})).toBeVisible();
});

test('drawer stores product threshold and location without replacing stock quantity',async()=>{
  const {update}=setup();
  fireEvent.click(await screen.findByRole('button',{name:'Pompa detayları'}));
  const dialog=within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('Minimum stok',{exact:false}),{target:{value:'15'}});
  fireEvent.change(dialog.getByLabelText('Depo / raf konumu'),{target:{value:'Ana depo B-03'}});
  fireEvent.click(dialog.getByRole('button',{name:'Ayarları kaydet'}));
  await waitFor(()=>expect(update).toHaveBeenCalledWith('pump',{minimum_stock:15,storage_location:'Ana depo B-03',expectedUpdated:rows[0].updated}));
  expect(await dialog.findByText('Stok ayarları kaydedildi.')).toBeVisible();
  expect(dialog.getByText('Kritik stok')).toBeVisible();
});

test('export uses selected products and includes their data in a downloadable CSV',async()=>{
  let captured;
  URL.createObjectURL=jest.fn((blob)=>{captured=blob;return 'blob:test';}); URL.revokeObjectURL=jest.fn();
  const click=jest.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});
  setup(); await screen.findByRole('button',{name:'Pompa stok işlemi'});
  fireEvent.click(screen.getByLabelText('Hortum seç'));
  fireEvent.click(screen.getByRole('button',{name:'Seçilenleri indir'}));
  expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  const csv=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(captured);});
  expect(csv).toContain('Hortum'); expect(csv).not.toContain('Pompa'); expect(csv).toContain('EUR');
  click.mockRestore();
});

test('read-only inventory keeps details and filters while stock and settings mutations are unavailable',async()=>{
 const {update,send}=setup({role:'viewer',permissions:{products:'read'}});
 await screen.findByText('Pompa');
 expect(screen.queryByRole('button',{name:'Stok işlemi',exact:true})).not.toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Pompa stok işlemi'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByText('Pompa'));
 expect(screen.queryByRole('button',{name:'Ayarları kaydet'})).not.toBeInTheDocument();
 expect(update).not.toHaveBeenCalled();expect(send).not.toHaveBeenCalled();
});
