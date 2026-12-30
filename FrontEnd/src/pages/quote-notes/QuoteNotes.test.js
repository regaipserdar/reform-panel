import React from 'react';
import {render,screen,fireEvent,waitFor,within} from '@testing-library/react';
import QuoteNotes from './index';
import {usePocketBase} from '../../PocketBaseContext';
jest.mock('../../PocketBaseContext',()=>({usePocketBase:jest.fn()}));
const row={id:'a',category:'Genel',content:'Örnek yönetim notu',sort_order:10,is_default:false,is_required:false,is_deleted:false,updated:'1'};
test('delete requires confirmation and can be restored from deleted list without removing quote snapshots',async()=>{
 const update=jest.fn().mockResolvedValueOnce({...row,is_deleted:true,updated:'2'}).mockResolvedValueOnce({...row,updated:'3'});
 const pb={authStore:{model:{id:'admin',role:'admin'}},collection:()=>({getFullList:jest.fn().mockResolvedValue([row]),update})};usePocketBase.mockReturnValue(pb);render(<QuoteNotes/>);
 await screen.findByText(row.content);fireEvent.click(screen.getByRole('button',{name:'Sil'}));expect(update).not.toHaveBeenCalled();
 fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Notu sil'}));await waitFor(()=>expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
 expect(update).toHaveBeenCalledWith('a',{is_deleted:true,expectedUpdated:'1'});expect(screen.getByText('Bu listede not bulunamadı')).toBeInTheDocument();
 fireEvent.keyDown(screen.getByLabelText('Not listesi'),{key:'ArrowDown'});fireEvent.click(screen.getByText('Silinenler'));
 fireEvent.click(screen.getByRole('button',{name:'Geri yükle'}));await waitFor(()=>expect(update).toHaveBeenCalledWith('a',{is_deleted:false,expectedUpdated:'2'}));
});
