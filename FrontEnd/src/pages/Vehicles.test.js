import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { PocketBaseContext } from '../PocketBaseContext';
import { MemoryRouter } from 'react-router-dom';
import Vehicles from './Vehicles';

const people = [{ id:'person',name:'Ayşe',surname:'Yılmaz',cellphone:'+90 555 000 00 01' }];
const vehicles = [
  { id:'car1',plate_number:'34 TEST 001',brand:'Ford',model:'Transit',odometer:51000,responsible_personnel:'person',responsible_name:'',responsible_phone:'',updated:'2026-12-29T10:00:00Z' },
  { id:'car2',plate_number:'34 TEST 002',brand:'Fiat',model:'Doblo',odometer:15000,responsible_name:'Deniz',responsible_phone:'+90 555 000 00 02',updated:'2026-12-29T10:00:00Z' },
];
const jobs = [
  { id:'job1',vehicle:'car1',title:'Yağ ve filtre değişimi',status:'Planlandı',job_type:'Periyodik bakım',priority:'Yüksek',due_date:'2020-01-01',due_km:50000,quantity:2,unit_cost:500,labor_cost:250,vat_rate:20,total_cost:1500,responsible_name:'Deniz Kaya',responsible_phone:'+90 555 000 00 02',service_name:'Örnek Servis',service_contact:'Can Usta',service_phone:'0212 000 00 03',service_address:'Örnek Cad. No:1 İstanbul',appointment_at:'2026-12-30T07:30:00Z',updated:'2026-12-29T10:00:00Z' },
  { id:'job2',vehicle:'car2',title:'Lastik değişimi',status:'Tamamlandı',job_type:'Lastik',priority:'Normal',quantity:4,unit_cost:500,labor_cost:0,vat_rate:20,total_cost:2400,completed_date:'2026-12-01',completed_km:14000,updated:'2026-12-29T10:00:00Z' },
];
function setup(entry = '/reform-vehicles') {
  const create = jest.fn().mockImplementation(async (body) => ({ ...body,id:'new',updated:'2026-12-29T11:00:00Z',total_cost:((Number(body.quantity)*Number(body.unit_cost)+Number(body.labor_cost))*(1+Number(body.vat_rate)/100)) }));
  const update = jest.fn().mockImplementation(async (id,body) => ({ ...body,id,updated:'2026-12-29T11:00:00Z' }));
  const send = jest.fn().mockResolvedValue({ items:[{ id:'audit',action:'vehicle_maintenance.update',created:'2026-12-29T11:00:00Z',details:{ actorName:'Admin',changes:[{ field:'status',previousValue:'Planlandı',newValue:'Serviste' }] } }],totalItems:1,totalPages:1 });
  const pb={authStore:{model:{id:'admin',role:'admin'}},collection:(name) => ({ getFullList:jest.fn().mockResolvedValue(name === 'vehicles' ? vehicles : name === 'personel' ? people : jobs),create,update }),send };
  render(<MemoryRouter initialEntries={[entry]}><PocketBaseContext.Provider value={pb}><Vehicles /></PocketBaseContext.Provider></MemoryRouter>);
  return { create,update,send };
}

test('work-order filters, contact links and service address show the stored records', async () => {
  setup(); await screen.findByRole('button',{ name:'Yağ ve filtre değişimi detayları' });
  expect(screen.queryByRole('button',{ name:'Lastik değişimi detayları' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{ name:'Tamamlanan 1' }));
  expect(screen.getByRole('button',{ name:'Lastik değişimi detayları' })).toBeVisible();
  fireEvent.change(screen.getByLabelText('İş durumu filtresi'),{ target:{ value:'all' } });
  fireEvent.change(screen.getByRole('searchbox',{ name:'Bakım ara' }),{ target:{ value:'Can Usta' } });
  expect(screen.queryByRole('button',{ name:'Lastik değişimi detayları' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{ name:'Yağ ve filtre değişimi detayları' }));
  const dialog=within(screen.getByRole('dialog'));
  expect(dialog.getByRole('link',{ name:/Servisi ara/ })).toHaveAttribute('href','tel:02120000003');
  expect(dialog.getByRole('link',{ name:/Haritada aç/ })).toHaveAttribute('href',expect.stringContaining(encodeURIComponent('Örnek Cad. No:1 İstanbul')));
  expect(dialog.getByText('Can Usta')).toBeVisible();
});

test('new maintenance copies the vehicle owner and saves service contacts with Turkey appointment time', async () => {
  const {create}=setup(); await screen.findByRole('button',{ name:'Yağ ve filtre değişimi detayları' });
  fireEvent.click(screen.getByRole('button',{ name:'Bakım planla',exact:true }));
  const dialog=within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('Araç',{ exact:true }),{ target:{ value:'car1' } });
  expect(dialog.getByLabelText('Sorumlu kişi')).toHaveValue('Ayşe Yılmaz');
  expect(dialog.getByLabelText('Sorumlu telefon')).toHaveValue('+90 555 000 00 01');
  fireEvent.change(dialog.getByLabelText('Yapılacak iş'),{ target:{ value:'Fren kontrolü' } });
  fireEvent.change(dialog.getByLabelText('Servis / gidilecek yer'),{ target:{ value:'Merkez Servis' } });
  fireEvent.change(dialog.getByLabelText('Aranacak kişi'),{ target:{ value:'Ece Hanım' } });
  fireEvent.change(dialog.getByLabelText('Servis telefon'),{ target:{ value:'0212 000 00 04' } });
  fireEvent.change(dialog.getByLabelText('Servis adresi'),{ target:{ value:'Örnek Sokak No:4' } });
  fireEvent.change(dialog.getByLabelText('Randevu tarihi ve saati (Türkiye)'),{ target:{ value:'2026-12-30T10:30' } });
  fireEvent.click(dialog.getByRole('button',{ name:'Kaydet',exact:true }));
  await waitFor(()=>expect(create).toHaveBeenCalledWith(expect.objectContaining({ title:'Fren kontrolü',vehicle:'car1',responsible_name:'Ayşe Yılmaz',assigned_personnel:'person',service_contact:'Ece Hanım',service_address:'Örnek Sokak No:4',appointment_at:'2026-12-30T07:30:00.000Z' })));
  expect(await screen.findByRole('button',{ name:'Fren kontrolü detayları' })).toBeVisible();
});

test('vehicle card saves personnel and phone with a stale-edit guard', async () => {
  const {update}=setup();
  fireEvent.click(await screen.findByRole('button',{ name:/^34 TEST 001/ }));
  fireEvent.click(screen.getByRole('button',{ name:'Araç kartını düzenle' }));
  const dialog=within(screen.getByRole('dialog'));
  expect(dialog.getByLabelText('Sorumlu kişi')).toHaveValue('Ayşe Yılmaz');
  fireEvent.change(dialog.getByLabelText('Sorumlu telefon'),{ target:{ value:'+90 555 000 00 09' } });
  fireEvent.click(dialog.getByRole('button',{ name:'Kaydet',exact:true }));
  await waitFor(()=>expect(update).toHaveBeenCalledWith('car1',expect.objectContaining({ responsible_name:'Ayşe Yılmaz',responsible_phone:'+90 555 000 00 09',expectedUpdated:vehicles[0].updated })));
  expect(await screen.findByText('Araç bilgileri kaydedildi.')).toBeVisible();
});

test('completion requires a date and history shows server-authored status changes', async () => {
  const {update,send}=setup();
  fireEvent.click(await screen.findByRole('button',{ name:'Yağ ve filtre değişimi detayları' }));
  fireEvent.click(screen.getByRole('tab',{ name:'İşlem geçmişi' }));
  expect(await screen.findByText('İş emri güncellendi')).toBeVisible();
  expect(send).toHaveBeenCalledWith('/api/vehicle-maintenance/job1/history',{ query:{ page:1 } });
  fireEvent.click(screen.getByRole('button',{ name:'İş emrini düzenle' }));
  const dialog=within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('İş durumu',{ exact:true }),{ target:{ value:'Tamamlandı' } });
  expect(dialog.getByLabelText('Tamamlanma tarihi')).toBeRequired();
  fireEvent.change(dialog.getByLabelText('Tamamlanma tarihi'),{ target:{ value:'2026-12-30' } });
  fireEvent.change(dialog.getByLabelText('Tamamlanma kilometresi'),{ target:{ value:'52000' } });
  fireEvent.click(dialog.getByRole('button',{ name:'Kaydet',exact:true }));
  await waitFor(()=>expect(update).toHaveBeenCalledWith('job1',expect.objectContaining({ status:'Tamamlandı',completed_date:'2026-12-30',completed_km:'52000',expectedUpdated:jobs[0].updated })));
});

test('failed save keeps edited work-order contact fields available', async () => {
  const {update}=setup(); update.mockRejectedValue({ status:409,message:'Kayıt değişmiş. Listeyi yenileyin.' });
  fireEvent.click(await screen.findByRole('button',{ name:'Yağ ve filtre değişimi detayları' }));
  fireEvent.click(screen.getByRole('button',{ name:'İş emrini düzenle' }));
  const dialog=within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('Aranacak kişi'),{ target:{ value:'Yeni Yetkili' } });
  fireEvent.click(dialog.getByRole('button',{ name:'Kaydet',exact:true }));
  expect(await dialog.findByRole('alert')).toHaveTextContent('Kayıt değişmiş');
  expect(dialog.getByLabelText('Aranacak kişi')).toHaveValue('Yeni Yetkili');
});

test('calendar deep link opens the linked maintenance even when it is completed', async () => {
  setup('/reform-vehicles?maintenance=job2');
  const dialog=within(await screen.findByRole('dialog'));
  expect(dialog.getByText('Lastik değişimi')).toBeVisible();
  expect(dialog.getByText('Tamamlandı',{ exact:true })).toBeVisible();
  expect(dialog.getByText('34 TEST 002 · Fiat Doblo')).toBeVisible();
});
