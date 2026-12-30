import {optionalList,mayRead,mayWrite} from '../../access';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Modal, ModalHeader, ModalBody, Form, FormFeedback, Input, Label, Row, Col, Button } from 'reactstrap';
import { useFormik } from "formik";
import * as Yup from "yup";
import Flatpickr from "react-flatpickr";
import Select from '../../Components/Common/TurkishSelect';
import QuickCreateSelect from '../../Components/Common/QuickCreateSelect';
import { eventDates } from './events.mjs';
import './event-details.css';

const eventTypeOptions = [
  { value: 'Rapor', label: 'Rapor' },
  { value: 'Bakım', label: 'Bakım' },
  { value: 'Onarım', label: 'Onarım' },
  { value: 'Teklif', label: 'Teklif' },
  { value: 'Hatırlatma', label: 'Hatırlatma' },
  { value: 'Proje Başlangıcı', label: 'Proje Başlangıcı' },
  { value: 'Proje Bitişi', label: 'Proje Bitişi' },
  { value: 'Fatura', label: 'Fatura' },
  { value: 'Tedarikçi', label: 'Tedarikçi' },
  { value: 'Teknik Servis', label: 'Teknik Servis' },
];

const relationFields = [['customer_id','customers','Müşteriler','customers'],['service_id','services','Hizmetler','calendar'],['product_id','products','Ürünler','products'],['invoice_id','invoices','Teklifler','invoices']];
const datesFor = event => event ? [new Date(event.start),new Date(event.end || event.start)] : [];
const dateText = value => {
  const date=new Date(value);
  return value && Number.isFinite(date.getTime()) ? date.toLocaleString('tr-TR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}) : 'Tarih belirtilmedi';
};

const EditEventModal = ({ isOpen, toggle, selectedEvent, onEventUpdated, pb, readOnly=false }) => {
  readOnly=readOnly || !mayWrite(pb,'calendar');
  const [editing,setEditing]=useState(false),[deleting,setDeleting]=useState(false);
  const writing=useRef(false);
  const [relatedData, setRelatedData] = useState({
    customers: [],
    services: [],
    products: [],
    invoices: [],
  });
  const [dateRange, setDateRange] = useState([new Date(), new Date()]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [relatedError,setRelatedError]=useState('');

  // Fetch related data without using AbortController
  const fetchRelatedData = useCallback(async () => {
    setIsLoading(true);
    setRelatedError('');
    try {
      const [customerRecords, serviceRecords, productRecords, invoiceRecords] = await Promise.all([
        optionalList(pb,'customers',{ $autoCancel: false }),
        optionalList(pb,'services',{ $autoCancel: false }),
        optionalList(pb,'products',{ $autoCancel: false }),
        optionalList(pb,'invoices',{ $autoCancel: false }),
      ]);

      setRelatedData({
        customers: customerRecords.map(customer => ({ value: customer.id, label: customer.name })),
        services: serviceRecords.map(service => ({ value: service.id, label: service.name || service.title || "İsimsiz Hizmet" })),
        products: productRecords.map(product => ({ value: product.id, label: product.product_name })),
        invoices: invoiceRecords.map(invoice => ({ value: invoice.id, label: invoice.title || invoice.name || "İsimsiz Teklif" })),
      });
    } catch (error) {
      // Only log errors that are not related to request cancellation
      if (!(error.name === "ClientResponseError" && error.status === 0)) {
        setRelatedError(error.message || 'İlişkili kayıtlar yüklenemedi.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [pb]);

  useEffect(() => {
    fetchRelatedData();
    // No need for a cleanup function as we're not using AbortController anymore
  }, [fetchRelatedData]);

  const validationSchema = Yup.object({
    title: Yup.string().required("Etkinlik adı zorunludur"),
    event_type: Yup.array().min(1, "En az bir etkinlik tipi seçilmelidir"),
  });

  const initialValues=useMemo(()=>({
    title:selectedEvent?.title || '',
    event_type:(Array.isArray(selectedEvent?.event_type)?selectedEvent.event_type:[]).map(type=>eventTypeOptions.find(option=>option.value===type) || {value:type,label:type}),
    description:selectedEvent?.description || '',
    location:selectedEvent?.location || '',
    status:selectedEvent?.status || 'Planlandı',
    cancellation_reason:selectedEvent?.cancellation_reason || '',
    ...Object.fromEntries(relationFields.map(([field,table])=>[field,(selectedEvent?.[field] || []).map(id=>relatedData[table].find(option=>option.value===id)).filter(Boolean)])),
  }),[selectedEvent,relatedData]);
  const formik = useFormik({
    initialValues,
    enableReinitialize:true,
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      if(readOnly || !editing || isLoading || relatedError || writing.current){setSubmitting(false);return;}
      writing.current=true;
      setError('');
      try {
        const eventData = {
          ...values,
          ...eventDates(dateRange),
          description: values.description.trim() || values.title.trim(),
          event_type: values.event_type.map(type => type.value),
          customer_id: values.customer_id.map(customer => customer.value),
          service_id: values.service_id.map(service => service.value),
          product_id: values.product_id.map(product => product.value),
          invoice_id: values.invoice_id.map(invoice => invoice.value),
        };
        for(const [field,module] of [['customer_id','customers'],['service_id','calendar'],['product_id','products'],['invoice_id','invoices']])if(!mayRead(pb,module))delete eventData[field];
        await pb.collection('events').update(selectedEvent.id, {...eventData,expectedUpdated:selectedEvent.updated,cancellation_reason:formik.values.cancellation_reason || ''});
        toggle();
        onEventUpdated();
      } catch (error) {
        setError(error.message);
      }
      writing.current=false;
      setSubmitting(false);
    },
  });

  useEffect(() => {
    setEditing(false);
    setError('');
    setDateRange(datesFor(selectedEvent));
  }, [selectedEvent,isOpen,readOnly]);

  const busy=formik.isSubmitting || deleting || writing.current;
  const startEditing=()=>{
    if(readOnly || busy || isLoading || relatedError)return;
    formik.resetForm();
    setDateRange(datesFor(selectedEvent));
    setError('');
    setEditing(true);
  };
  const cancelEditing=()=>{
    if(busy)return;
    formik.resetForm();
    setDateRange(datesFor(selectedEvent));
    setError('');
    setEditing(false);
    // Include any independently created related records when editing again.
    fetchRelatedData();
  };

  const handleDeleteEvent = async () => {
    if(readOnly || !editing || busy || writing.current)return;
    if (!window.confirm("Bu etkinlik silinsin mi?")) return;
    if (selectedEvent && selectedEvent.id) {
      try {
        writing.current=true;
        setDeleting(true);
        setError('');
        await pb.collection('events').delete(selectedEvent.id);
        toggle();
        onEventUpdated();
      } catch (error) {
        setError(error.message);
      } finally {
        writing.current=false;
        setDeleting(false);
      }
    }
  };

  return (
    <Modal isOpen={isOpen} toggle={busy?undefined:toggle} backdrop={busy?'static':true} keyboard={!busy} centered size="lg" className="planning-modal schedule-event-modal">
      <ModalHeader toggle={busy?undefined:toggle} tag="h5" className="schedule-modal-header">
        {editing && !readOnly?'Etkinliği düzenle':'Etkinlik bilgileri'}
      </ModalHeader>
      <ModalBody>
        {error && <p role="alert" className="alert alert-danger">{error}</p>}
        {relatedError && <p role="alert" className="alert alert-danger">{relatedError} <Button type="button" color="link" size="sm" onClick={fetchRelatedData} disabled={isLoading}>Yeniden dene</Button></p>}
        {!editing || readOnly ? <section className="event-details" aria-label="Etkinlik özeti">
          <div className="event-details-heading"><span>TAKVİM ETKİNLİĞİ</span><h2>{selectedEvent?.title || 'İsimsiz etkinlik'}</h2><span className="event-details-status">{selectedEvent?.status || 'Planlandı'}</span></div>
          <dl className="event-details-grid">
            <div className="event-details-wide"><dt>Etkinlik tarihi</dt><dd>{dateText(selectedEvent?.start)} – {dateText(selectedEvent?.end || selectedEvent?.start)}<small>Cihaz saat dilimi</small></dd></div>
            <div><dt>Etkinlik tipi</dt><dd>{initialValues.event_type.map(option=>option.label).join(', ') || 'Belirtilmedi'}</dd></div>
            <div><dt>Konum</dt><dd>{selectedEvent?.location || 'Belirtilmedi'}</dd></div>
            <div className="event-details-wide"><dt>Açıklama</dt><dd>{selectedEvent?.description || 'Açıklama eklenmemiş.'}</dd></div>
            {selectedEvent?.status==='İptal Edildi' && <div className="event-details-wide"><dt>İptal nedeni</dt><dd>{selectedEvent.cancellation_reason || 'Belirtilmedi'}</dd></div>}
            {relationFields.filter(([, , ,module])=>mayRead(pb,module)).map(([field,table,label])=><div key={field}><dt>{label}</dt><dd>{isLoading?'Yükleniyor…':relatedError?'Bilgiler yüklenemedi.':selectedEvent?.[field]?.length?<ul>{selectedEvent[field].map(id=><li key={id}>{relatedData[table].find(option=>option.value===id)?.label || 'Kayıt bulunamadı'}</li>)}</ul>:'Bağlı kayıt yok.'}</dd></div>)}
          </dl>
          <div className="event-details-actions"><Button type="button" color="light" onClick={toggle}>Kapat</Button>{!readOnly && <Button type="button" color="primary" disabled={isLoading || Boolean(relatedError)} onClick={startEditing}><i className="ri-edit-line me-1" aria-hidden="true"/>Düzenle</Button>}</div>
        </section> : <Form onSubmit={formik.handleSubmit}><fieldset disabled={readOnly || busy}>
          <Row>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-title">Etkinlik Adı</Label>
                <Input id="edit-event-title" autoFocus
                  name="title"
                  type="text"
                  {...formik.getFieldProps('title')}
                  invalid={formik.touched.title && formik.errors.title}
                />
                {formik.touched.title && formik.errors.title && (
                  <FormFeedback type="invalid">{formik.errors.title}</FormFeedback>
                )}
              </div>
            </Col>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-event_type">Etkinlik Tipi</Label>
                <Select isDisabled={readOnly || busy} inputId="edit-event-event_type"
                  isMulti
                  name="event_type"
                  options={eventTypeOptions}
                  className="basic-multi-select"
                  classNamePrefix="select"
                  value={formik.values.event_type}
                  onChange={(selectedOptions) => formik.setFieldValue('event_type', selectedOptions)}
                />
              </div>
            </Col>
          </Row>
          <Row>
            <Col md={12}>
              <div className="mb-3">
                <Label htmlFor="edit-event-date">Etkinlik Tarihi</Label>
                <Flatpickr disabled={readOnly || busy} id="edit-event-date"
                  className="form-control"
                  options={{
                    mode: "range",
                    dateFormat: "Y-m-d H:i",
                    enableTime: true,
                    time_24hr: true,
                  }}
                  value={dateRange}
                  onChange={(dates) => setDateRange(dates)}
                />
              </div>
            </Col>
          </Row>
          <Row>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-description">Açıklama</Label>
                <Input id="edit-event-description"
                  type="textarea"
                  rows="3"
                  {...formik.getFieldProps('description')}
                />
              </div>
            </Col>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-location">Konum</Label>
                <Input id="edit-event-location"
                  name="location"
                  type="text"
                  {...formik.getFieldProps('location')}
                />
              </div>
            </Col>
          </Row>
          <Row>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-status">Durum</Label>
                <Input id="edit-event-status"
                  type="select"
                  name="status"
                  {...formik.getFieldProps('status')}
                >
                  <option value="Planlandı">Planlandı</option>
                  <option value="Devam Ediyor">Devam Ediyor</option>
                  <option value="Bekliyor">Bekliyor</option>
                  <option value="Gecikti">Gecikti</option>
                  <option value="Tamamlandı">Tamamlandı</option>
                  <option value="İptal Edildi">İptal Edildi</option>
                </Input>
              </div>
            </Col>
          </Row>
          <Row>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-customer_id">Müşteriler</Label>
                <QuickCreateSelect pb={pb} kind="customers" isDisabled={readOnly || busy || !mayRead(pb,'customers')} inputId="edit-event-customer_id"
                  isMulti
                  name="customer_id"
                  options={relatedData.customers}
                  className="basic-multi-select"
                  classNamePrefix="select"
                  value={formik.values.customer_id}
                  onChange={(selected) => formik.setFieldValue('customer_id', selected)}
                  placeholder="Seçiniz..."
                />
              </div>
            </Col>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-service_id">Hizmetler</Label>
                <QuickCreateSelect pb={pb} kind="services" isDisabled={readOnly || busy || !mayRead(pb,'calendar')} inputId="edit-event-service_id"
                  isMulti
                  name="service_id"
                  options={relatedData.services}
                  className="basic-multi-select"
                  classNamePrefix="select"
                  value={formik.values.service_id}
                  onChange={(selected) => formik.setFieldValue('service_id', selected)}
                  placeholder="Seçiniz..."
                />
              </div>
            </Col>
          </Row>
          <Row>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-product_id">Ürünler</Label>
                <QuickCreateSelect pb={pb} kind="products" isDisabled={readOnly || busy || !mayRead(pb,'products')} inputId="edit-event-product_id"
                  isMulti
                  name="product_id"
                  options={relatedData.products}
                  className="basic-multi-select"
                  classNamePrefix="select"
                  value={formik.values.product_id}
                  onChange={(selected) => formik.setFieldValue('product_id', selected)}
                  placeholder="Seçiniz..."
                />
              </div>
            </Col>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="edit-event-invoice_id">Teklifler</Label>
                <Select isDisabled={readOnly || busy || !mayRead(pb,'invoices')} inputId="edit-event-invoice_id"
                  isMulti
                  name="invoice_id"
                  options={relatedData.invoices}
                  className="basic-multi-select"
                  classNamePrefix="select"
                  value={formik.values.invoice_id}
                  onChange={(selected) => formik.setFieldValue('invoice_id', selected)}
                  placeholder="Seçiniz..."
                />
              </div>
            </Col>
          </Row>
          {formik.values.status === 'İptal Edildi' && <div className="mb-3"><Label htmlFor="event-cancel-reason">İptal nedeni</Label><Input id="event-cancel-reason" type="textarea" maxLength={1000} {...formik.getFieldProps('cancellation_reason')}/></div>}
          <Row>
            <Col className="text-end">
              <Button type="button" color="light" className="me-2" disabled={busy} onClick={cancelEditing}>Vazgeç</Button>
              <Button hidden={readOnly} type="submit" color="primary" disabled={busy}>
                {formik.isSubmitting?'Kaydediliyor…':'Değişiklikleri Kaydet'}
              </Button>
              <Button hidden={readOnly} type="button" className="ms-2" color="danger" onClick={handleDeleteEvent} disabled={busy}>
                {deleting?'Siliniyor…':'Sil'}
              </Button>
            </Col>
          </Row>
        </fieldset></Form>}
      </ModalBody>
    </Modal>
  );
};

export default EditEventModal;
