import React from 'react';
import { render,screen,fireEvent,within,waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { PocketBaseContext } from '../../PocketBaseContext';
import ScheduleOverview from './ScheduleOverview';
import Dashboard from './index';
import { dateKey } from '../../domain/calendar.mjs';

jest.mock('./QuoteUpdates',()=>()=>null);
jest.mock('./pocketbaseServices',()=>({useDashboardServices:()=>({getStatistics:mockStats,getRecentActivities:mockRecent})}));
const mockStats=jest.fn(),mockRecent=jest.fn();
function data(overrides={}) {
  const start=new Date();start.setDate(start.getDate()+1);start.setHours(10,0,0,0);
  const past=new Date(start);past.setDate(past.getDate()-2);
  return {events:[{id:'visit',title:'Müşteri ziyareti',start:start.toISOString(),extendedProps:{status:'Planlandı',event_type:['Toplantı']}},{id:'job',title:'34 TEST · Bakım',start:dateKey(start),allDay:true,extendedProps:{status:'Planlandı',maintenance_id:'job'}},{id:'closed',title:'Biten iş',start:start.toISOString(),extendedProps:{status:'Tamamlandı'}},{id:'past',title:'Dünkü açık etkinlik',start:past.toISOString(),extendedProps:{status:'Planlandı'}}],jobs:[{id:'km',vehicle:'v',title:'Km bakımı',status:'Planlandı',due_km:100}],vehicles:[{id:'v',plate_number:'34 TEST',odometer:200}],loading:false,error:'',updatedAt:new Date(),refreshing:false,fetchEvents:jest.fn(),...overrides};
}
test('dashboard combines upcoming events, dated jobs and mileage attention with exact links',()=>{
  render(<MemoryRouter><PocketBaseContext.Provider value={{authStore:{model:{role:'admin'}}}}><ScheduleOverview data={data()}/></PocketBaseContext.Provider></MemoryRouter>);
  expect(screen.getByRole('link',{name:/Müşteri ziyareti/})).toHaveAttribute('href','/reform-calendar?event=visit');
  expect(screen.getByRole('link',{name:/34 TEST · Bakım/})).toHaveAttribute('href','/reform-vehicles?maintenance=job');
  expect(screen.getByRole('link',{name:/Km bakımı/})).toHaveAttribute('href','/reform-vehicles?maintenance=km');
  expect(screen.getByRole('link',{name:/Dünkü açık etkinlik/})).toHaveAttribute('href','/reform-calendar?event=past');
  expect(screen.queryByText('Biten iş')).not.toBeInTheDocument();
  expect(screen.getByRole('link',{name:/Durum bekleyen/})).toHaveTextContent('1');
  fireEvent.click(screen.getByRole('button',{name:'Bugün',exact:true}));
  expect(screen.getByText('Bu dönem için açık plan yok')).toBeVisible();
});
test('failed initial loading shows unavailable counts and retry, not a false empty success',()=>{
  const rows=data({events:[],jobs:[],vehicles:[],error:'Offline',updatedAt:null});
  render(<MemoryRouter><PocketBaseContext.Provider value={{authStore:{model:{role:'admin'}}}}><ScheduleOverview data={rows}/></PocketBaseContext.Provider></MemoryRouter>);
  expect(screen.getByRole('alert')).toHaveTextContent('Takvim ve bakım verileri yüklenemedi');
  expect(screen.getByRole('link',{name:/Bugünün planı/})).toHaveTextContent('—');
  expect(screen.queryByText('Takip bekleyen kayıt yok')).not.toBeInTheDocument();
  fireEvent.click(within(screen.getByRole('alert')).getByRole('button',{name:'Tekrar dene'}));
  expect(rows.fetchEvents).toHaveBeenCalledTimes(1);
});
test('dashboard and mini calendar share one calendar fetch and refresh the same source',async()=>{
  mockStats.mockResolvedValue({products:3});mockRecent.mockResolvedValue([]);
  const calls=jest.fn().mockResolvedValue([]), pb={send:jest.fn().mockResolvedValue({items:[],totalPages:1}),authStore:{model:{id:'admin',role:'admin'}},collection:(name)=>({getFullList:(options)=>calls(name,options)})};
  render(<MemoryRouter><PocketBaseContext.Provider value={pb}><Dashboard/></PocketBaseContext.Provider></MemoryRouter>);
  await screen.findByText('Takip bekleyen kayıt yok');
  expect(calls.mock.calls.filter(([name])=>name==='events')).toHaveLength(1);
  expect(calls.mock.calls.filter(([name])=>name==='vehicle_maintenance')).toHaveLength(1);
  fireEvent.click(screen.getByRole('button',{name:'Yenile',exact:true}));
  await waitFor(()=>expect(calls.mock.calls.filter(([name])=>name==='events')).toHaveLength(2));
});
