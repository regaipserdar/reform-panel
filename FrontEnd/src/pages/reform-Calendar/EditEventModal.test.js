import React from 'react';
import {render,screen,fireEvent,waitFor} from '@testing-library/react';
import EditEventModal from './EditEventModal';
jest.mock('react-flatpickr',()=>({value,onChange,disabled})=><input aria-label="Tarihler" disabled={disabled} value={value.map(date=>new Date(date).toISOString()).join(' / ')} onChange={event=>onChange(event.target.value.split(' / ').map(date=>new Date(date)))}/>);
const selectedEvent={id:'event',title:'Servis planı',event_type:['Bakım'],start:new Date('2027-01-03T10:00:00Z'),end:new Date('2027-01-03T11:00:00Z'),customer_id:['client'],product_id:['product'],invoice_id:['quote'],updated:'e1'};
test('editing calendar details preserves relations to closed modules by omitting those fields',async()=>{
 const update=jest.fn().mockResolvedValue({}),collections=jest.fn(()=>({getFullList:jest.fn().mockResolvedValue([]),update}));
 const pb={authStore:{model:{role:'operator',permissions:{calendar:'write'}}},collection:collections};
 render(<EditEventModal isOpen pb={pb} selectedEvent={selectedEvent} toggle={jest.fn()} onEventUpdated={jest.fn()}/>);
 await edit();
 fireEvent.change(await screen.findByLabelText('Etkinlik Adı'),{target:{value:'Yeni servis planı'}});
 fireEvent.click(screen.getByRole('button',{name:'Değişiklikleri Kaydet'}));
 await waitFor(()=>expect(update).toHaveBeenCalled());
 const body=update.mock.calls[0][1];expect(body.title).toBe('Yeni servis planı');expect(body).not.toHaveProperty('customer_id');expect(body).not.toHaveProperty('product_id');expect(body).not.toHaveProperty('invoice_id');
 expect(collections.mock.calls.every(([table])=>['services','events'].includes(table))).toBe(true);
});
test('read-only event details have no save or delete action',async()=>{
 const pb={authStore:{model:{role:'viewer',permissions:{calendar:'read'}}},collection:()=>({getFullList:jest.fn().mockResolvedValue([])})};
 render(<EditEventModal isOpen pb={pb} selectedEvent={selectedEvent} toggle={jest.fn()} onEventUpdated={jest.fn()}/>);
 expect(await screen.findByRole('region',{name:'Etkinlik özeti'})).toHaveTextContent('Servis planı');expect(screen.queryByRole('button',{name:'Düzenle',exact:true})).not.toBeInTheDocument();expect(screen.queryByRole('textbox')).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Sil'})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Değişiklikleri Kaydet'})).not.toBeInTheDocument();
 await screen.findByText('Bağlı kayıt yok.');
});

async function edit(){await waitFor(()=>expect(screen.getByRole('button',{name:'Düzenle',exact:true})).toBeEnabled());fireEvent.click(screen.getByRole('button',{name:'Düzenle',exact:true}));await screen.findByLabelText('Etkinlik Adı');}
function client(){
 const records={customers:[{id:'client',name:'Örnek tesis'}],products:[{id:'product',product_name:'Dedektör'}],invoices:[{id:'quote',title:'Bakım teklifi'}],services:[]};
 const update=jest.fn().mockResolvedValue({}),remove=jest.fn(),load=jest.fn().mockImplementation(table=>Promise.resolve(records[table] || []));
 const pb={authStore:{model:{role:'admin'}},collection:table=>({getFullList:()=>load(table),update,delete:remove})};
 return {pb,update,remove,load};
}
test('opening shows a summary; editing and cancelling restores saved fields and dates without writes',async()=>{
 const {pb,update,remove}=client(),toggle=jest.fn();
 render(<EditEventModal isOpen pb={pb} selectedEvent={{...selectedEvent,description:'Kayıtlı açıklama',location:'Merkez ofis'}} toggle={toggle} onEventUpdated={jest.fn()}/>);
 expect(screen.getByRole('heading',{name:'Etkinlik bilgileri'})).toBeVisible();
 expect(screen.queryByRole('textbox')).not.toBeInTheDocument();expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Sil'})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Değişiklikleri Kaydet'})).not.toBeInTheDocument();
 expect(await screen.findByText('Örnek tesis')).toBeVisible();expect(screen.getByText('Dedektör')).toBeVisible();expect(screen.getByText('Bakım teklifi')).toBeVisible();
 await edit();
 fireEvent.change(screen.getByLabelText('Etkinlik Adı'),{target:{value:'Kaydedilmemiş başlık'}});
 fireEvent.change(screen.getByLabelText('Konum'),{target:{value:'Başka adres'}});
 fireEvent.change(screen.getByLabelText('Tarihler'),{target:{value:'2027-01-05T10:00:00Z / 2027-01-05T11:00:00Z'}});
 fireEvent.click(screen.getByRole('button',{name:'Vazgeç',exact:true}));
 expect(screen.getByRole('region',{name:'Etkinlik özeti'})).toHaveTextContent('Servis planı');expect(screen.getByText('Merkez ofis')).toBeVisible();expect(screen.queryByText('Kaydedilmemiş başlık')).not.toBeInTheDocument();
 expect(update).not.toHaveBeenCalled();expect(remove).not.toHaveBeenCalled();expect(toggle).not.toHaveBeenCalled();
 await edit();expect(screen.getByLabelText('Etkinlik Adı')).toHaveValue('Servis planı');expect(screen.getByLabelText('Konum')).toHaveValue('Merkez ofis');expect(screen.getByLabelText('Tarihler')).toHaveValue('2027-01-03T10:00:00.000Z / 2027-01-03T11:00:00.000Z');expect(screen.getByText('Örnek tesis')).toBeVisible();
});
test('a failed save stays editable and retains the draft until cancelled',async()=>{
 const {pb,update}=client(),toggle=jest.fn();update.mockRejectedValue(Error('Kayıt değişmiş; yeniden açın.'));
 render(<EditEventModal isOpen pb={pb} selectedEvent={selectedEvent} toggle={toggle} onEventUpdated={jest.fn()}/>);await edit();
 fireEvent.change(screen.getByLabelText('Etkinlik Adı'),{target:{value:'Taslak'}});fireEvent.click(screen.getByRole('button',{name:'Değişiklikleri Kaydet'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('Kayıt değişmiş');expect(screen.getByLabelText('Etkinlik Adı')).toHaveValue('Taslak');expect(toggle).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole('button',{name:'Vazgeç',exact:true}));expect(screen.queryByRole('textbox')).not.toBeInTheDocument();expect(screen.queryByRole('alert')).not.toBeInTheDocument();expect(screen.getByText('Servis planı')).toBeVisible();
 await waitFor(()=>expect(screen.getByRole('button',{name:'Düzenle',exact:true})).toBeEnabled());
});
test('reopening the same event always returns to its summary and drops the unsaved draft',async()=>{
 const {pb,update}=client(),props={pb,selectedEvent,toggle:jest.fn(),onEventUpdated:jest.fn()};
 const {rerender}=render(<EditEventModal isOpen {...props}/>);await edit();fireEvent.change(screen.getByLabelText('Etkinlik Adı'),{target:{value:'Geçici değişiklik'}});
 rerender(<EditEventModal isOpen={false} {...props}/>);rerender(<EditEventModal isOpen {...props}/>);
 expect(screen.getByRole('region',{name:'Etkinlik özeti'})).toHaveTextContent('Servis planı');expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
 await edit();expect(screen.getByLabelText('Etkinlik Adı')).toHaveValue('Servis planı');expect(update).not.toHaveBeenCalled();
});
test('related-data errors preserve the summary and require successful retry before editing',async()=>{
 const {pb,load}=client();load.mockRejectedValueOnce(Error('Bağlantı hatası'));
 render(<EditEventModal isOpen pb={pb} selectedEvent={selectedEvent} toggle={jest.fn()} onEventUpdated={jest.fn()}/>);
 expect(await screen.findByRole('alert')).toHaveTextContent('Bağlantı hatası');expect(screen.getByRole('button',{name:'Düzenle',exact:true})).toBeDisabled();expect(screen.getByText('Servis planı')).toBeVisible();
 fireEvent.click(screen.getByRole('button',{name:'Yeniden dene'}));await edit();expect(screen.getByLabelText('Etkinlik Adı')).toHaveValue('Servis planı');expect(screen.getByText('Örnek tesis')).toBeVisible();
});
