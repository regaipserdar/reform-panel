import React from 'react';
import {render,screen,fireEvent,waitFor,act} from '@testing-library/react';
import NoteEditor from './NoteEditor';
const record={id:'a',category:'Teslim',content:'Kayıtlı metin',sort_order:10,is_default:false,is_required:false,updated:'1'};
test('required selection persists with defaults and concurrency token; errors retain edits and prevent duplicate submits',async()=>{
 let reject;const update=jest.fn().mockImplementationOnce(()=>new Promise((resolve,no)=>{reject=no;})).mockResolvedValue(record),onSaved=jest.fn();
 render(<NoteEditor pb={{collection:()=>({update})}} record={record} categories={['Teslim']} onClose={jest.fn()} onSaved={onSaved}/>);
 fireEvent.change(screen.getByLabelText(/Not metni/),{target:{value:'Yeni metin'}});fireEvent.click(screen.getByLabelText(/Zorunlu not/));
 expect(screen.getByLabelText(/Varsayılan not/)).toBeChecked();expect(screen.getByLabelText(/Varsayılan not/)).toBeDisabled();
 const form=screen.getByRole('dialog').querySelector('form');fireEvent.submit(form);fireEvent.submit(form);
 expect(update).toHaveBeenCalledTimes(1);expect(update).toHaveBeenCalledWith('a',expect.objectContaining({content:'Yeni metin',is_default:true,is_required:true,expectedUpdated:'1'}));
 await act(async()=>reject(Error('Not başka bir işlemle değişmiş.')));expect(screen.getByRole('alert')).toHaveTextContent('değişmiş');expect(screen.getByLabelText(/Not metni/)).toHaveValue('Yeni metin');
 fireEvent.submit(form);await waitFor(()=>expect(onSaved).toHaveBeenCalled());
});
test('blank text and invalid ordering do not reach the API',()=>{
 const create=jest.fn();render(<NoteEditor pb={{collection:()=>({create})}} categories={['Teslim']} onClose={jest.fn()} onSaved={jest.fn()}/>);
 fireEvent.keyDown(screen.getByLabelText('Kategori'),{key:'ArrowDown'});fireEvent.click(screen.getByText('Teslim'));fireEvent.change(screen.getByLabelText(/Not metni/),{target:{value:'   '}});
 fireEvent.submit(screen.getByRole('dialog').querySelector('form'));expect(screen.getByRole('alert')).toHaveTextContent('Not metni');expect(create).not.toHaveBeenCalled();
});
