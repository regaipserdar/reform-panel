import React from 'react';
import { render,screen,fireEvent,waitFor,within } from '@testing-library/react';
import PlanningEditor from './PlanningEditor';
import KanbanBoard from './KanbanBoard';
import EventContextMenu from './EventContextMenu';
import { planningDefaults } from '../../domain/planning.mjs';

const record={...planningDefaults,id:'event',title:'Proje teslimi',status:'Planlandı',updated:'2026-01-01T10:00:00Z'};
const event={id:'event',title:'Proje teslimi',start:'2027-01-05T07:00:00Z',extendedProps:{status:'Planlandı',record}};
function setup(row=record,patch={}){const update=jest.fn().mockResolvedValue(row),saved=jest.fn().mockResolvedValue(undefined),close=jest.fn();const pb={authStore:{model:{id:'admin',role:'admin'}},collection:()=>({getOne:jest.fn().mockResolvedValue(row),update})};render(<PlanningEditor event={event} patch={patch} pb={pb} onClose={close} onSaved={saved}/>);return{update,saved,close};}
test('planning saves partial collection with the latest version and preserves independent work state',async()=>{
 const {update,saved}=setup();await screen.findByLabelText('İş durumu');
 fireEvent.change(screen.getByLabelText('Takip türü'),{target:{value:'receivable'}});
 fireEvent.change(screen.getByLabelText('Toplam tutar'),{target:{value:'100.30'}});fireEvent.change(screen.getByLabelText('Alınan toplam tutar'),{target:{value:'30.10'}});
 fireEvent.change(screen.getByLabelText('Son işlem tarihi'),{target:{value:'2026-01-01'}});fireEvent.change(screen.getByLabelText('Beklenen ödeme tarihi'),{target:{value:'2027-01-10'}});
 fireEvent.click(screen.getByRole('button',{name:'Değişiklikleri kaydet'}));
 await waitFor(()=>expect(update).toHaveBeenCalledWith('event',expect.objectContaining({expectedUpdated:record.updated,status:'Planlandı',payment_mode:'receivable',payment_amount:100.3,paid_amount:30.1,payment_due_date:'2027-01-10'})));expect(saved).toHaveBeenCalledTimes(1);
});
test('cancellation requires a reason and does not erase existing payments',async()=>{
 const row={...record,payment_mode:'receivable',payment_amount:100,paid_amount:40,payment_due_date:'2027-01-10',payment_date:'2026-01-01'};
 const {update}=setup(row,{status:'İptal Edildi'});await screen.findByLabelText('İptal nedeni');
 fireEvent.submit(document.querySelector('.planning-modal form'));expect(await screen.findByRole('alert')).toHaveTextContent('İptal nedenini girin');expect(update).not.toHaveBeenCalled();
 expect(screen.getByLabelText('Takip türü')).toBeDisabled();expect(screen.getByLabelText('Para birimi')).toBeDisabled();
 fireEvent.change(screen.getByLabelText('İptal nedeni'),{target:{value:'Müşteri erteledi'}});fireEvent.click(screen.getByRole('button',{name:'Değişiklikleri kaydet'}));
 await waitFor(()=>expect(update).toHaveBeenCalledWith('event',expect.objectContaining({status:'İptal Edildi',cancellation_reason:'Müşteri erteledi',paid_amount:40,payment_amount:100})));
});
test('failed stale save retains the form and does not report success',async()=>{
 const update=jest.fn().mockRejectedValue(new Error('Kayıt değişmiş. Yeniden açın.')),close=jest.fn();const pb={authStore:{model:{id:'admin',role:'admin'}},collection:()=>({getOne:jest.fn().mockResolvedValue(record),update})};
 render(<PlanningEditor event={event} pb={pb} onClose={close} onSaved={jest.fn()}/>);await screen.findByLabelText('İş durumu');fireEvent.click(screen.getByRole('button',{name:'Değişiklikleri kaydet'}));
 expect(await screen.findByRole('alert')).toHaveTextContent('Kayıt değişmiş');expect(close).not.toHaveBeenCalled();expect(screen.getByLabelText('İş durumu')).toHaveValue('Planlandı');
});
test('kanban includes undated maintenance and uses a review form for a drop',()=>{
 const manage=jest.fn();const maintenance={id:'maintenance:job',title:'Km bakımı',start:null,allDay:true,extendedProps:{maintenance_id:'job',status:'Planlandı',record:{...record,id:'job'}}};
 render(<KanbanBoard canEdit={()=>true} events={[maintenance,event]} onOpen={jest.fn()} onManage={manage} onMenu={jest.fn()}/>);
 expect(within(screen.getByRole('region',{name:'Planlanan'})).getByText('Km bakımı')).toBeVisible();expect(screen.getByText('Tarih belirlenmedi')).toBeVisible();
 const transfer={getData:()=>maintenance.id};fireEvent.drop(screen.getByRole('region',{name:'Devam eden'}),{dataTransfer:transfer});expect(manage).toHaveBeenCalledWith(maintenance,{status:'Serviste'});
 fireEvent.click(screen.getByRole('button',{name:'Zamana göre'}));
 fireEvent.drop(screen.getByRole('region',{name:'Yaklaşan işler'}),{dataTransfer:transfer});expect(manage).toHaveBeenCalledTimes(1);
});
test('context menu supports accessible color actions and Escape focus restoration',()=>{
 const close=jest.fn(),color=jest.fn(),anchor=document.createElement('button');document.body.appendChild(anchor);anchor.focus();
 const result=render(<EventContextMenu context={{event,x:100,y:100,anchor}} onClose={close} onOpen={jest.fn()} onManage={jest.fn()} onColor={color} onFilterColor={jest.fn()}/>);
 fireEvent.click(screen.getByRole('menuitem',{name:'Kırmızı yap'}));expect(color).toHaveBeenCalledWith(event,'rose');
 fireEvent.keyDown(screen.getByRole('menu'),{key:'Escape'});expect(close).toHaveBeenCalledTimes(2);
 result.unmount();expect(anchor).toHaveFocus();anchor.remove();
});

test('read-only planning keeps close and history available while saving is unavailable',async()=>{
 const close=jest.fn(),update=jest.fn(),pb={authStore:{model:{role:'viewer',permissions:{calendar:'read'}}},collection:()=>({getOne:jest.fn().mockResolvedValue(record),update})};
 render(<PlanningEditor event={event} pb={pb} onClose={close} onSaved={jest.fn()}/>);
 expect(await screen.findByLabelText('İş durumu')).toBeDisabled();
 expect(screen.queryByRole('button',{name:'Değişiklikleri kaydet'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Kapat',exact:true}));expect(close).toHaveBeenCalledTimes(1);expect(update).not.toHaveBeenCalled();
});
