import React, { useId, useRef, useState } from 'react';
import { Modal, ModalBody, ModalFooter, ModalHeader } from 'reactstrap';
import { usePocketBase } from '../../PocketBaseContext';
import { maintenanceCost } from '../../domain/operations.mjs';
import { appointmentInput, appointmentISO, jobStatuses, jobTypes, personName, priorities, validateVehicleFields } from '../../domain/vehicles.mjs';
import { money } from '../reform-Invoices/InvoiceDetail/quote.mjs';

export function Field({ label, name, draft, change, type = 'text', wide, children, ...props }) {
  const id = useId();
  return <div className={'fleet-field' + (wide ? ' wide' : '')}><label htmlFor={id}>{label}</label>{children ? React.cloneElement(children,{ id }) :
    (type === 'textarea' ? <textarea id={id} className="form-control" rows={3} value={draft[name] ?? ''} onChange={(e) => change(name,e.target.value)} {...props} /> :
      <input id={id} className="form-control" type={type} value={draft[name] ?? ''} onChange={(e) => change(name,e.target.value)} {...props} />)}</div>;
}
function Section({ title, icon, children, hint }) {
  return <section className="fleet-form-section"><h3><i className={icon} aria-hidden="true" />{title}</h3>{hint && <p className="fleet-help">{hint}</p>}<div className="fleet-form-grid">{children}</div></section>;
}
function PersonFields({ people, draft, change, relation }) {
  return <>
    <Field label="Kayıtlı personel" wide><select className="form-select" value={draft[relation] || ''} onChange={(e) => {
      const person = people.find((p) => p.id === e.target.value);
      change(relation,e.target.value,person ? { responsible_name:personName(person), responsible_phone:person.cellphone || person.phone || '' } : {});
    }}><option value="">Elle gir / personel seç</option>{people.map((person) => <option key={person.id} value={person.id}>{personName(person)}</option>)}</select></Field>
    <Field label="Sorumlu kişi" name="responsible_name" draft={draft} change={(name,value) => change(name,value,{ [relation]:'' })} maxLength={120} placeholder="Ad soyad" />
    <Field label="Sorumlu telefon" name="responsible_phone" draft={draft} change={change} type="tel" maxLength={50} placeholder="+90 5xx xxx xx xx" />
  </>;
}

export default function Editor({ vehicle, task, vehicles, people, close, saved }) {
  const pb = usePocketBase();
  const isTask = task !== undefined;
  const assigned = people.find((p) => p.id === vehicle?.responsible_personnel);
  const [draft,setDraft] = useState(() => isTask ? {
    vehicle:vehicle?.id || '', title:'', status:'Planlandı', job_type:'Periyodik bakım', priority:'Normal', due_date:'', due_km:0,
    completed_date:'', completed_km:0, quantity:1, unit_cost:0, labor_cost:0, vat_rate:20, notes:'',
    assigned_personnel:vehicle?.responsible_personnel || '', responsible_name:vehicle?.responsible_name || personName(assigned),
    responsible_phone:vehicle?.responsible_phone || assigned?.cellphone || assigned?.phone || '',
    service_name:'', service_contact:'', service_phone:'', service_address:'', service_reference:'', cancellation_reason:'', ...task,
    appointment_at:appointmentInput(task?.appointment_at), due_date:task?.due_date?.slice(0,10) || '', completed_date:task?.completed_date?.slice(0,10) || '',
  } : { plate_number:'', brand:'', model:'', year:0, odometer:0, maintenance_period:'', rented_company:'', ...vehicle,
    responsible_name:vehicle?.responsible_name || personName(assigned), responsible_phone:vehicle?.responsible_phone || assigned?.cellphone || assigned?.phone || '' });
  const [busy,setBusy] = useState(false), [error,setError] = useState(''), [uncertain,setUncertain] = useState(false);
  const guard = useRef(false);
  const change = (name,value,extra = {}) => setDraft((old) => ({ ...old,[name]:value,...extra }));
  const field = (name,label,props = {}) => <Field key={name} name={name} label={label} draft={draft} change={change} {...props} />;
  let cost;
  try { if (isTask) cost = maintenanceCost(draft); } catch { /* Display total after valid inputs. */ }
  async function submit(event) {
    event.preventDefault(); if (guard.current || uncertain) return;
    guard.current = true; setBusy(true); setError('');
    try {
      const body = { ...draft, ...(draft.id ? { expectedUpdated:draft.updated } : {}) };
      if (isTask) { body.appointment_at = appointmentISO(draft.appointment_at); maintenanceCost(body); }
      validateVehicleFields(body,isTask);
      const collection = pb.collection(isTask ? 'vehicle_maintenance' : 'vehicles');
      const record = await (draft.id ? collection.update(draft.id,body) : collection.create(body));
      saved(record,isTask);
    } catch (e) {
      setError(e.message); setUncertain(e.status === 0 || e.status >= 500);
    } finally { guard.current = false; setBusy(false); }
  }
  return <Modal isOpen centered size="xl" toggle={busy ? undefined : close} className="fleet-dialog" labelledBy="fleet-editor-title">
    <ModalHeader id="fleet-editor-title" toggle={busy ? undefined : close}><span className="fleet-eyebrow">{isTask ? 'BAKIM YÖNETİMİ' : 'ARAÇ KARTI'}</span>{isTask ? draft.id ? 'İş emrini düzenle' : 'Yeni bakım planla' : draft.id ? 'Araç bilgilerini düzenle' : 'Yeni araç ekle'}</ModalHeader>
    <form onSubmit={submit}><ModalBody>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {uncertain && <p className="alert alert-warning">Sonuç doğrulanamadı. Yeniden kaydetmeden önce pencereyi kapatıp listeyi yenileyin.</p>}
      <fieldset disabled={busy || uncertain} className="fleet-editor-columns">
        <div>
          {isTask ? <>
            <Section title="İş ve planlama" icon="ri-calendar-check-line" hint="Takvimde görünmesi için planlanan tarih veya servis randevusu girin.">
              <Field label="Araç" wide><select className="form-select" required disabled={!!draft.id} value={draft.vehicle} onChange={(e) => {
                const car = vehicles.find((v) => v.id === e.target.value), person = people.find((p) => p.id === car?.responsible_personnel);
                change('vehicle',e.target.value,{ assigned_personnel:car?.responsible_personnel || '', responsible_name:car?.responsible_name || personName(person), responsible_phone:car?.responsible_phone || person?.cellphone || person?.phone || '' });
              }}><option value="">Araç seçin</option>{vehicles.map((car) => <option key={car.id} value={car.id}>{car.plate_number || 'Plakasız'} · {car.brand} {car.model}</option>)}</select></Field>
              {field('title','Yapılacak iş',{ wide:true, required:true, maxLength:200, placeholder:'Örn. 60.000 km periyodik bakım' })}
              <Field label="Bakım türü"><select className="form-select" value={draft.job_type} onChange={(e) => change('job_type',e.target.value)}>{jobTypes.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Öncelik"><select className="form-select" value={draft.priority} onChange={(e) => change('priority',e.target.value)}>{priorities.map((s) => <option key={s}>{s}</option>)}</select></Field>
              {field('due_date','Planlanan bakım tarihi',{ type:'date' })}
              {field('due_km','Bakım kilometresi',{ type:'number', min:0, max:1e8, required:true })}
              <Field label="İş durumu" wide><select className="form-select" value={draft.status} onChange={(e) => change('status',e.target.value)}>{jobStatuses.map((s) => <option key={s}>{s}</option>)}</select></Field>
              {draft.status === 'Tamamlandı' && <>{field('completed_date','Tamamlanma tarihi',{ type:'date', required:true })}{field('completed_km','Tamamlanma kilometresi',{ type:'number', min:0, max:1e8, required:true })}<p className="fleet-help wide">Aracın güncel kilometresi araç kartından ayrıca güncellenir.</p></>}
              {draft.status === 'İptal Edildi' && field('cancellation_reason','İptal nedeni',{ type:'textarea', required:true, maxLength:1000, wide:true })}
            </Section>
            <Section title="İş sorumlusu" icon="ri-user-follow-line" hint="Bakımı takip edecek veya aracı servise götürecek kişi."><PersonFields people={people} draft={draft} change={change} relation="assigned_personnel" /></Section>
          </> : <>
            <Section title="Araç bilgileri" icon="ri-roadster-line">
              {field('plate_number','Plaka',{ required:true, maxLength:30, placeholder:'34 ABC 123' })}{field('odometer','Güncel kilometre',{ type:'number', min:0, max:1e8, required:true })}
              {field('brand','Marka',{ maxLength:100 })}{field('model','Model',{ maxLength:100 })}{field('year','Model yılı (bilinmiyorsa 0)',{ type:'number', min:0, max:2200 })}
              {field('maintenance_period','Bakım periyodu',{ maxLength:200, placeholder:'Örn. 15.000 km / 12 ay' })}
              {field('rented_company','Kiralama firması',{ maxLength:160, wide:true, placeholder:'Varsa kiralama firması' })}
            </Section>
          </>}
        </div><div>
          {isTask ? <>
            <Section title="Servis ve randevu" icon="ri-map-pin-line" hint="Gidilecek yer ve randevu için aranacak yetkili.">
              {field('service_name','Servis / gidilecek yer',{ wide:true, maxLength:160, placeholder:'Servis veya atölye adı' })}
              {field('service_contact','Aranacak kişi',{ maxLength:120, placeholder:'Servis yetkilisi' })}
              {field('service_phone','Servis telefon',{ type:'tel', maxLength:50, placeholder:'+90 212 xxx xx xx' })}
              {field('service_address','Servis adresi',{ type:'textarea', wide:true, maxLength:1000, placeholder:'Mahalle, cadde, bina, ilçe / il' })}
              {field('appointment_at','Randevu tarihi ve saati (Türkiye)',{ type:'datetime-local' })}
              {field('service_reference','Servis referansı / dosya no',{ maxLength:100 })}
            </Section>
            <Section title="Maliyet hesabı" icon="ri-calculator-line" hint="Tüm maliyetler TL. Açık işlerde planlanan, tamamlanan işlerde gerçekleşen tutar.">
              {field('quantity','Parça / hizmet miktarı',{ type:'number', min:0.001, step:'any', required:true })}
              {field('unit_cost','Birim fiyat (₺)',{ type:'number', min:0, step:'any', required:true })}
              {field('labor_cost','İşçilik (₺)',{ type:'number', min:0, step:'any', required:true })}
              {field('vat_rate','KDV (%)',{ type:'number', min:0, max:100, step:'any', required:true })}
              <div className="fleet-cost-preview wide"><span>Ara toplam <b>{cost ? money(cost.subtotal) : '—'}</b></span><span>KDV <b>{cost ? money(cost.tax) : '—'}</b></span><strong>Toplam <b>{cost ? money(cost.total) : '—'}</b></strong></div>
            </Section>
          </> : <Section title="Araç sorumlusu" icon="ri-user-line" hint="Araçtan sorumlu personeli seçin veya iletişim bilgilerini elle girin."><PersonFields people={people} draft={draft} change={change} relation="responsible_personnel" /></Section>}
        </div>
        {isTask && <Section title="İş açıklaması ve notlar" icon="ri-file-text-line">{field('notes','Bakım notları',{ type:'textarea', wide:true, maxLength:5000, placeholder:'Yapılacak işlemler, teslim bilgileri ve servis notları…' })}</Section>}
      </fieldset>
    </ModalBody><ModalFooter><span className="fleet-save-note">{isTask ? 'Durum ve bilgi değişiklikleri işlem geçmişine kaydedilir.' : 'Sorumlu bilgileri yeni bakım planlarında kullanılabilir.'}</span><button type="button" className="btn btn-light" disabled={busy} onClick={close}>Vazgeç</button><button className="btn btn-primary" disabled={busy || uncertain}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button></ModalFooter></form>
  </Modal>;
}
