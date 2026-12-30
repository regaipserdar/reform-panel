import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { PocketBaseContext } from '../../PocketBaseContext';
import MonthGrid from './MonthGrid';

const mockRevert=jest.fn(), mockGotoDate=jest.fn();
jest.mock('@fullcalendar/core/locales/tr',()=>({}));
jest.mock('@fullcalendar/daygrid',()=>({}));
jest.mock('@fullcalendar/timegrid',()=>({}));
jest.mock('@fullcalendar/list',()=>({}));
jest.mock('@fullcalendar/multimonth',()=>({}));
jest.mock('@fullcalendar/interaction',()=>({}));
jest.mock('@fullcalendar/react',()=>{
  const React=require('react');
  return React.forwardRef(function Calendar(props,ref) {
    React.useImperativeHandle(ref,()=>({getApi:()=>({gotoDate:mockGotoDate,updateSize:()=>{},unselect:()=>{},changeView:(type)=>props.datesSet({view:{type,title:'Test dönem'},start:new Date(2027,0,1),end:new Date(2027,1,1)})})}));
    return <div data-testid="calendar">{props.events.map((event)=><button key={event.id} onClick={()=>props.eventClick({event:{...event,start:new Date(event.start),extendedProps:event.extendedProps,classNames:[]},jsEvent:{preventDefault:jest.fn()}})}>{event.title}</button>)}
      <button onClick={()=>props.eventDrop({event:props.events.find((event)=>event.extendedProps.maintenance_id),revert:mockRevert})}>Bakımı taşımayı dene</button>
      <button onClick={()=>props.select({start:new Date(2027,0,5,10),end:new Date(2027,0,5,11),allDay:false})}>Saat aralığı seç</button></div>;
  });
});
jest.mock('./EditEventModal',()=>({selectedEvent,toggle})=><div role="dialog" aria-label="Etkinlik düzenle"><span>{selectedEvent.title}</span><button onClick={toggle}>Kapat</button></div>);
jest.mock('./CreateEventModal',()=>({selectedEvent,toggle})=><div role="dialog" aria-label="Etkinlik oluştur"><span>{selectedEvent.start.getHours()}:00–{selectedEvent.end.getHours()}:00</span><button onClick={toggle}>Kapat</button></div>);
function Location() { const location=useLocation();return <output data-testid="location">{location.pathname+location.search}</output>; }
function setup(path='/reform-calendar',user={id:'admin',role:'admin'}) {
  const update=jest.fn();
  const pb={send:jest.fn().mockResolvedValue({items:[],totalPages:1}),authStore:{model:user},collection:(table)=>({update,getFullList:jest.fn().mockResolvedValue(table==='vehicles'?[{id:'car',plate_number:'34 TEST'}]:table==='vehicle_maintenance'?[{id:'job',vehicle:'car',title:'Periyodik bakım',status:'Planlandı',due_date:'2027-01-05'}]:[{id:'normal',title:'Müşteri ziyareti',start_date:'2027-01-05T07:00:00Z',end_date:'2027-01-05T08:00:00Z',event_type:['Toplantı'],status:'Planlandı'}])})};
  const result=render(<MemoryRouter initialEntries={[path]}><PocketBaseContext.Provider value={pb}><MonthGrid/><Location/></PocketBaseContext.Provider></MemoryRouter>);
  return {...result,update};
}

test('calendar maintenance opens its work order and never writes to the normal event collection',async()=>{
  const {update}=setup();
  const event=await screen.findByRole('button',{name:'34 TEST · Periyodik bakım'});
  fireEvent.click(screen.getByRole('button',{name:'Bakımı taşımayı dene'}));
  expect(mockRevert).toHaveBeenCalledTimes(1);expect(update).not.toHaveBeenCalled();
  fireEvent.click(event);
  await waitFor(()=>expect(screen.getByTestId('location')).toHaveTextContent('/reform-vehicles?maintenance=job'));
});
test('calendar source filters and time-grid controls change visible work',async()=>{
  setup(); await screen.findByRole('button',{name:'Müşteri ziyareti'});
  fireEvent.keyDown(screen.getByRole('combobox',{name:'Kayıt kaynağı'}),{key:'ArrowDown'});
  fireEvent.click(await screen.findByRole('option',{name:'Araç bakımları'}));
  expect(screen.queryByRole('button',{name:'Müşteri ziyareti'})).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:'34 TEST · Periyodik bakım'})).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'Temizle'}));
  expect(screen.getByRole('button',{name:'Müşteri ziyareti'})).toBeVisible();
  expect(screen.getByText('Tüm kayıtlar')).toBeVisible();
  fireEvent.click(screen.getByRole('button',{name:'Hafta',exact:true}));
  expect(screen.getByRole('button',{name:'Hafta',exact:true})).toHaveAttribute('aria-pressed','true');
  fireEvent.click(screen.getByRole('button',{name:'Saat aralığı seç'}));
  expect(screen.getByRole('dialog',{name:'Etkinlik oluştur'})).toHaveTextContent('10:00–11:00');
});
test('dashboard event links select the date and open the correct record',async()=>{
  setup('/reform-calendar?event=normal');
  expect(await screen.findByRole('dialog',{name:'Etkinlik düzenle'})).toHaveTextContent('Müşteri ziyareti');
  expect(mockGotoDate).toHaveBeenCalledWith('2027-01-05');
  await waitFor(()=>expect(screen.getByTestId('location').textContent).toBe('/reform-calendar'));
});
test('fullscreen fallback supports modal use, Escape and unmount cleanup',async()=>{
  const request=jest.fn().mockRejectedValue(new Error('Unavailable'));
  Object.defineProperty(document.documentElement,'requestFullscreen',{configurable:true,value:request});
  const {unmount}=setup(); await screen.findByRole('button',{name:'Müşteri ziyareti'});
  fireEvent.click(screen.getByRole('button',{name:'Tam ekran',exact:true}));
  await waitFor(()=>expect(request).toHaveBeenCalledTimes(1));
  expect(document.body).toHaveClass('schedule-focus');
  const source=screen.getByRole('combobox',{name:'Kayıt kaynağı'});
  fireEvent.keyDown(source,{key:'ArrowDown'});
  expect(await screen.findByRole('option',{name:'Araç bakımları'})).toBeVisible();
  fireEvent.keyDown(source,{key:'Escape'});
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(document.body).toHaveClass('schedule-focus');
  fireEvent.click(screen.getByRole('button',{name:'Yeni etkinlik'}));
  fireEvent.keyDown(document,{key:'Escape'}); expect(document.body).toHaveClass('schedule-focus');
  fireEvent.click(screen.getByRole('button',{name:'Kapat'}));
  fireEvent.keyDown(document,{key:'Escape'});
  expect(document.body).not.toHaveClass('schedule-focus');
  expect(screen.getByRole('button',{name:'Tam ekran',exact:true})).toHaveFocus();
  fireEvent.click(screen.getByRole('button',{name:'Tam ekran',exact:true}));
  unmount(); expect(document.body).not.toHaveClass('schedule-focus');
  delete document.documentElement.requestFullscreen;
});
test('attention links apply the pending-event filter',async()=>{
  setup('/reform-calendar?status=overdue&source=event');
  expect(await screen.findByText('Durum bekleyenler')).toBeVisible();
  expect(screen.getByText('Etkinlikler')).toBeVisible();
});

test('read-only calendar opens details but does not create events when a range is selected',async()=>{
 const {update}=setup('/reform-calendar',{role:'viewer',permissions:{calendar:'read'}});
 await screen.findByRole('button',{name:'Müşteri ziyareti',exact:true});
 expect(screen.queryByRole('button',{name:'Yeni etkinlik'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Saat aralığı seç'}));
 expect(screen.queryByRole('dialog',{name:'Etkinlik oluştur'})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Müşteri ziyareti',exact:true}));
 expect(screen.getByRole('dialog')).toBeVisible();expect(update).not.toHaveBeenCalled();
});
