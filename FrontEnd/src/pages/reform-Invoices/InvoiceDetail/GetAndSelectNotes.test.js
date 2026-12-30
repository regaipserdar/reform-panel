import React from 'react';
import {PocketBaseContext} from '../../../PocketBaseContext';
import {render,screen,fireEvent} from '@testing-library/react';
import GetAndSelectNotes,{NoteSelector} from './GetAndSelectNotes';
const required={key:'a',template_id:'a',category:'Genel',text:'Zorunlu metin',required:true};
const old={key:'1-0',category:'Genel',text:'Kayıtlı eski metin'};
const items=[{id:'a',category:'Genel',content:'Yeni zorunlu metin',is_required:true},{id:'b',legacy_key:'1-0',category:'Genel',content:'Yeni isteğe bağlı metin'}];
test('existing required text stays locked while optional legacy selection keeps its saved snapshot',()=>{
 const onSave=jest.fn();render(<NoteSelector initialNotes={[required,old]} required={[required]} items={items} onClose={jest.fn()} onSave={onSave}/>);
 expect(screen.getByRole('checkbox',{name:/Yeni zorunlu/})).toBeDisabled();expect(screen.getByRole('checkbox',{name:'Yeni isteğe bağlı metin'})).toBeChecked();
 expect(screen.queryByRole('button',{name:'Notu kaldır: Zorunlu metin'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Seçimi uygula'}));expect(onSave).toHaveBeenCalledWith([required,old]);
});
test('cancel discards local selections and re-opening starts with the parent draft',()=>{
 const onChange=jest.fn();render(<PocketBaseContext.Provider value={{authStore:{model:{role:'admin'}}}}><GetAndSelectNotes value={[old]} required={[]} library={{policy:{items},loading:false,refresh:jest.fn()}} onChange={onChange}/></PocketBaseContext.Provider>);
 fireEvent.click(screen.getByText('Notları düzenle'));fireEvent.click(screen.getByRole('checkbox',{name:'Yeni isteğe bağlı metin'}));fireEvent.click(screen.getByRole('button',{name:'Vazgeç'}));
 expect(onChange).not.toHaveBeenCalled();fireEvent.click(screen.getByText('Notları düzenle'));expect(screen.getByRole('checkbox',{name:'Yeni isteğe bağlı metin'})).toBeChecked();
});
test('manual notes are applied only after adding to selection; existing quote may choose a new required template optionally',()=>{
 const onSave=jest.fn();Object.defineProperty(global,'crypto',{configurable:true,value:{randomUUID:()=> 'manual-id'}});
 render(<NoteSelector initialNotes={[]} required={[]} items={items} onClose={jest.fn()} onSave={onSave}/>);
 fireEvent.click(screen.getByRole('checkbox',{name:/Yeni zorunlu/}));expect(screen.getByRole('checkbox',{name:/Yeni zorunlu/})).not.toBeDisabled();
 fireEvent.click(screen.getByText('Manuel giriş'));fireEvent.change(screen.getByLabelText('Özel not'),{target:{value:'Özel açıklama'}});expect(screen.getByText('Seçimi uygula')).toBeDisabled();
 fireEvent.click(screen.getByText('Seçime ekle'));fireEvent.click(screen.getByText('Seçimi uygula'));
 expect(onSave.mock.calls[0][0]).toEqual(expect.arrayContaining([expect.objectContaining({text:'Özel açıklama',category:'ÖZEL NOTLAR'}),expect.objectContaining({text:'Yeni zorunlu metin',required:false})]));
});
