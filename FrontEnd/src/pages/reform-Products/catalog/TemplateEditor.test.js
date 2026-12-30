import React from 'react';
import {render,screen,fireEvent,waitFor,act} from '@testing-library/react';
import TemplateEditor from './TemplateEditor';
const category={id:'cat',brand_name:'Algılama',category_type:['Ürün']};
const record={id:'template',category:'cat',title:'Dedektör',unit:'Adet',name_pattern:'Dedektör {Marka}',spec_fields:['Marka'],updated:'original',is_archived:false};
const fill=(label,value)=>fireEvent.change(screen.getByLabelText(label),{target:{value}});
test('template edits persist structured fields with concurrency token and retain entered values on error',async()=>{
  let reject;
  const update=jest.fn().mockImplementationOnce(()=>new Promise((resolve,no)=>{reject=no;})).mockResolvedValue({...record,title:'Yeni dedektör'});
  const onSaved=jest.fn();render(<TemplateEditor pb={{collection:()=>({update})}} category={category} record={record} onClose={jest.fn()} onSaved={onSaved}/>);
  fill('Şablon adı / ürün türü','Yeni dedektör');fill('Teknik alanlar (her satıra bir alan)','Marka\nBağlantı');fill('Ürün adı kalıbı','Dedektör {Marka} {Bağlantı}');
  const form=screen.getByRole('dialog').querySelector('form');fireEvent.submit(form);fireEvent.submit(form);
  expect(update).toHaveBeenCalledTimes(1);expect(update).toHaveBeenCalledWith('template',expect.objectContaining({title:'Yeni dedektör',spec_fields:['Marka','Bağlantı'],expectedUpdated:'original'}));
  await act(async()=>reject(new Error('Şablon değişmiş.')));
  expect(screen.getByRole('alert')).toHaveTextContent('Şablon değişmiş');expect(screen.getByLabelText('Teknik alanlar (her satıra bir alan)')).toHaveValue('Marka\nBağlantı');
  fireEvent.submit(form);await waitFor(()=>expect(onSaved).toHaveBeenCalled());
});
test('template form rejects repeated fields and missing placeholder names before saving',async()=>{
  const update=jest.fn();render(<TemplateEditor pb={{collection:()=>({update})}} category={category} record={record} onClose={jest.fn()} onSaved={jest.fn()}/>);
  fill('Teknik alanlar (her satıra bir alan)','Marka\nmarka');fireEvent.click(screen.getByRole('button',{name:'Şablonu kaydet'}));
  expect(screen.getByRole('alert')).toHaveTextContent('tekrarlanamaz');
  fill('Teknik alanlar (her satıra bir alan)','Model');fireEvent.click(screen.getByRole('button',{name:'Şablonu kaydet'}));
  expect(screen.getByRole('alert')).toHaveTextContent('teknik alan listesinde');expect(update).not.toHaveBeenCalled();
});
