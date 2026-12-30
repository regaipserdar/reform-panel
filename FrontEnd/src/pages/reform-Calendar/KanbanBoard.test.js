import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import KanbanBoard from './KanbanBoard';
import { planningDefaults } from '../../domain/planning.mjs';

const makeEvent=(id,start,status='Planlandı',extra={})=>({id,title:id,start,allDay:true,extendedProps:{status,record:{...planningDefaults},...extra}});
const plans=[
  makeEvent('Tarihi geçen keşif','2026-12-28'),
  makeEvent('Bugünkü teslim','2026-12-30'),
  makeEvent('Yakındaki ziyaret','2027-01-03'),
  makeEvent('Gelecek ayın işi','2027-02-01'),
  makeEvent('Tarihsiz iş emri',null,'Planlama bekliyor',{work_order_id:'job'}),
];
const staged=[
  makeEvent('Servisteki araç',null,'Serviste',{maintenance_id:'vehicle'}),
  makeEvent('Parça bekleyen araç',null,'Parça bekliyor',{maintenance_id:'waiting'}),
  makeEvent('Bitmiş iş','2026-12-28','Tamamlandı'),
  makeEvent('İptal edilmiş iş','2027-02-01','İptal Edildi'),
];
beforeEach(()=>{jest.useFakeTimers();jest.setSystemTime(new Date('2026-12-30T12:00:00Z'));});
afterEach(()=>jest.useRealTimers());
const column=name=>screen.getByRole('region',{name});
function setup(events=[...plans,...staged],canEdit=()=>true){
  const onManage=jest.fn(),onOpen=jest.fn();
  render(<KanbanBoard events={events} canEdit={canEdit} onManage={onManage} onOpen={onOpen} onMenu={jest.fn()}/>);
  return {onManage,onOpen};
}
test('default status grouping includes every planned date and undated work exactly once',()=>{
  setup();
  expect(screen.getByRole('button',{name:'Duruma göre'})).toHaveAttribute('aria-pressed','true');
  expect(screen.queryByRole('region',{name:'Yaklaşan işler'})).not.toBeInTheDocument();
  expect(within(column('Planlanan')).getAllByRole('article')).toHaveLength(5);
  plans.forEach(event=>expect(within(column('Planlanan')).getByRole('button',{name:event.title,exact:true})).toBeVisible());
  ['Devam eden','Bekleyen','Tamamlanan','İptal edilen'].forEach((name,index)=>expect(within(column(name)).getByRole('button',{name:staged[index].title,exact:true})).toBeVisible());
  expect(screen.getAllByRole('article')).toHaveLength(9);
  expect(screen.getByText('Planlandı · Tarihi geçti')).toBeVisible();
});
test('date grouping splits pending dates without duplicating cards or changing balances',()=>{
  const receivable=makeEvent('Tahsilatlı iş','2026-12-30','Planlandı',{record:{...planningDefaults,payment_mode:'receivable',payment_amount:100,paid_amount:25,payment_due_date:'2027-01-10',payment_date:'2026-12-28'}});
  setup([...plans,...staged,receivable]);
  const before=document.querySelector('.kanban-balances').textContent;
  fireEvent.click(screen.getByRole('button',{name:'Zamana göre'}));
  expect(within(column('Yaklaşan işler')).getAllByRole('article')).toHaveLength(4);
  expect(within(column('İleri tarihli / Tarihsiz')).getAllByRole('article')).toHaveLength(2);
  expect(within(column('İleri tarihli / Tarihsiz')).getByText('Tarihsiz iş emri')).toBeVisible();
  expect(screen.getAllByRole('article')).toHaveLength(10);
  expect(document.querySelector('.kanban-balances')).toHaveTextContent(before);
  fireEvent.click(screen.getByRole('button',{name:'Duruma göre'}));
  expect(within(column('Planlanan')).getAllByRole('article')).toHaveLength(6);
  expect(screen.getAllByRole('article')).toHaveLength(10);
  expect(document.querySelector('.kanban-balances')).toHaveTextContent(before);
});
test('dropping into planned proposes a reviewed status change only in status grouping',()=>{
  const {onManage}=setup();
  const transfer={getData:()=>staged[0].id};
  fireEvent.drop(column('Planlanan'),{dataTransfer:transfer});
  expect(onManage).toHaveBeenCalledWith(staged[0],{status:'Planlandı'});
  // The card stays in its saved stage until the parent persists a reviewed change.
  expect(within(column('Devam eden')).getByText(staged[0].title)).toBeVisible();
  fireEvent.drop(column('Devam eden'),{dataTransfer:transfer});
  fireEvent.click(screen.getByRole('button',{name:'Zamana göre'}));
  fireEvent.drop(column('İleri tarihli / Tarihsiz'),{dataTransfer:transfer});
  fireEvent.drop(column('Yaklaşan işler'),{dataTransfer:transfer});
  expect(onManage).toHaveBeenCalledTimes(1);
});
test('read-only cards remain accessible but cannot propose a status change by dropping',()=>{
  const {onManage,onOpen}=setup(plans,()=>false);
  screen.getAllByRole('article').forEach(card=>expect(card).toHaveAttribute('draggable','false'));
  fireEvent.drop(column('Devam eden'),{dataTransfer:{getData:()=>plans[0].id}});
  expect(onManage).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:plans[0].title,exact:true}));
  expect(onOpen).toHaveBeenCalledWith(plans[0]);
});
