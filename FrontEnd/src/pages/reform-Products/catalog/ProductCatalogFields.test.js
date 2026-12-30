import React,{useState} from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import ProductCatalogFields from './ProductCatalogFields';
const rows=[{id:'pump',brand_name:'Yangın pompaları',code_prefix:'PMP',catalog_key:'pump',category_type:['Ürün']},{id:'alarm',brand_name:'Yangın algılama',code_prefix:'YAL',catalog_key:'alarm',category_type:['Ürün']},{id:'old',brand_name:'Arşiv kategori',category_type:['Ürün'],is_archived:true}];
function Host({initial={},list=jest.fn().mockResolvedValue(rows),initialTemplate=''}) {
  const [value,setValue]=useState({product_name:'',stock_type:'',technical_specs:{},...initial});
  const [pb]=useState(()=>({collection:table=>({getFullList:table==='category'?list:jest.fn().mockResolvedValue([{id:'alarm-detector',category:'alarm',title:'Yangın dedektörü',unit:'Adet',name_pattern:'Dedektör · {Marka} {Model}',spec_fields:['Marka','Model','Panel uyumluluğu']},{id:'pump-main',category:'pump',title:'Yangın pompası',unit:'Adet',name_pattern:'Pompa · {Marka} {Model}',spec_fields:['Marka','Model']}])})}));
  return <><ProductCatalogFields pb={pb} value={value} onChange={setValue} initialTemplate={initialTemplate}/><output data-testid="draft">{JSON.stringify(value)}</output></>;
}
const draft=()=>JSON.parse(screen.getByTestId('draft').textContent);
async function select(label,text) {
  const input=await screen.findByRole('combobox',{name:label});await waitFor(()=>expect(input).toBeEnabled());
  fireEvent.change(input,{target:{value:text}});fireEvent.keyDown(input,{key:'ArrowDown'});fireEvent.keyDown(input,{key:'Enter'});
}
test('deep linked template selects category, unit and empty technical fields without stock or price',async()=>{
  render(<Host initialTemplate="alarm-detector"/>);
  await waitFor(()=>expect(draft().catalog_template).toBe('alarm-detector'));
  expect(draft()).toMatchObject({primary_category:'alarm',category_prefix:'YAL',product_name:'Yangın dedektörü',stock_type:'Adet',category_relation:['alarm']});
  expect(draft()).not.toHaveProperty('stock_quantity');expect(draft()).not.toHaveProperty('sales_price_excl_vat');
  fireEvent.change(screen.getByLabelText('Panel uyumluluğu'),{target:{value:'Model A'}});
  expect(draft().technical_specs['Panel uyumluluğu']).toBe('Model A');
  fireEvent.change(screen.getByLabelText('Marka'),{target:{value:'Test'}});
  fireEvent.click(screen.getByRole('button',{name:'Adı kalıptan oluştur'}));
  expect(draft().product_name).toBe('Dedektör · Test');
});
test('category/template changes preserve entered name, code, secondary tags and technical values',async()=>{
  render(<Host initial={{product_name:'Özel ürün',product_code:'OLD-1',primary_category:'pump',category_relation:['pump','tag'],catalog_template:'pump-main',technical_specs:{Marka:'Örnek'}}}/>);
  await select('Ana kategori','Yangın algılama');await select('Ürün şablonu','Yangın dedektörü');
  expect(draft()).toMatchObject({product_name:'Özel ürün',product_code:'OLD-1',primary_category:'alarm',category_relation:['alarm','tag'],catalog_template:'alarm-detector',technical_specs:{Marka:'Örnek'}});
  expect(screen.getByLabelText('Marka')).toHaveValue('Örnek');
  fireEvent.change(screen.getByRole('combobox',{name:'Ana kategori'}),{target:{value:'Arşiv kategori'}});
  expect(screen.getByText('Sonuç bulunamadı')).toBeVisible();
});
test('failed category fetch can retry while preserving the product draft',async()=>{
  const list=jest.fn().mockRejectedValueOnce(new Error('Bağlantı hatası')).mockResolvedValueOnce(rows);
  render(<Host initial={{product_name:'Taslak'}} list={list}/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Kategoriler yüklenemedi');
  expect(screen.getByLabelText('Ana kategori')).toBeDisabled();
  fireEvent.click(screen.getByRole('button',{name:'Kategorileri yeniden yükle'}));
  await waitFor(()=>expect(screen.getByRole('combobox',{name:'Ana kategori'})).toBeEnabled());
  expect(draft().product_name).toBe('Taslak');
});
