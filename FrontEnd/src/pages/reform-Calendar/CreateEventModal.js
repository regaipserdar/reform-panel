import {optionalList,mayRead,mayWrite} from '../../access';
import React, { useState, useEffect, useCallback } from 'react';
import { Modal, ModalHeader, ModalBody, Form, FormFeedback, Input, Label, Row, Col, Button } from 'reactstrap';
import { useFormik } from "formik";
import * as Yup from "yup";
import Flatpickr from "react-flatpickr";
import Select from '../../Components/Common/TurkishSelect';
import QuickCreateSelect from '../../Components/Common/QuickCreateSelect';
import { eventDates } from './events.mjs';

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

const CreateEventModal = ({ isOpen, toggle, selectedEvent, onEventAdded, pb }) => {
  const [relatedData, setRelatedData] = useState({
    customers: [],
    services: [],
    products: [],
    invoices: [],
  });
  const [dateRange, setDateRange] = useState([new Date(), new Date()]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchRelatedData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [customerRecords, serviceRecords, productRecords, invoiceRecords] = await Promise.all([
        optionalList(pb,'customers'),
        optionalList(pb,'services'),
        optionalList(pb,'products'),
        optionalList(pb,'invoices'),
      ]);

      setRelatedData({
        customers: customerRecords.map(customer => ({ value: customer.id, label: customer.name })),
        services: serviceRecords.map(service => ({ value: service.id, label: service.name || service.title || "İsimsiz Hizmet" })),
        products: productRecords.map(product => ({ value: product.id, label: product.product_name })),
        invoices: invoiceRecords.map(invoice => ({ value: invoice.id, label: invoice.title || invoice.name || "İsimsiz Teklif" })),
      });
    } catch (error) {
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [pb]);

  useEffect(() => {
    fetchRelatedData();
    if (selectedEvent) {
      setDateRange([selectedEvent.start, selectedEvent.end]);
    }
  }, [selectedEvent, fetchRelatedData]);

  const validationSchema = Yup.object({
    title: Yup.string().required("Etkinlik adı zorunludur"),
    event_type: Yup.array().min(1, "En az bir etkinlik tipi seçilmelidir"),
  });

  const formik = useFormik({
    initialValues: {
      title: "",
      event_type: [],
      description: "",
      location: "",
      status: "Planlandı",
      cancellation_reason:"",
      customer_id: null,
      service_id: null,
      product_id: null,
      invoice_id: null,
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting, resetForm }) => {
      try {
        const eventData = {
          ...values,
          ...eventDates(dateRange),
          description: values.description.trim() || values.title.trim(),
          event_type: values.event_type.map(type => type.value),
          customer_id: values.customer_id ? [values.customer_id.value] : [],
          service_id: values.service_id ? [values.service_id.value] : [],
          product_id: values.product_id ? [values.product_id.value] : [],
          invoice_id: values.invoice_id ? [values.invoice_id.value] : [],
        };
        await pb.collection('events').create(eventData);
        resetForm();
        setDateRange([new Date(), new Date()]);
        toggle();
        onEventAdded();
      } catch (error) {
        setError(error.message);
      }
      setSubmitting(false);
    },
  });

  if (isLoading) {
    return <div>Yükleniyor…</div>;
  }

  return (
    <Modal isOpen={isOpen} toggle={toggle} centered size="lg" className="planning-modal schedule-event-modal">
      <ModalHeader toggle={toggle} tag="h5" className="schedule-modal-header">
        Etkinlik Oluştur
      </ModalHeader>
      <ModalBody>
        {error && <p role="alert" className="alert alert-danger">{error}</p>}
        <Form onSubmit={formik.handleSubmit}>
          <Row>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="create-event-title">Etkinlik Adı</Label>
                <Input id="create-event-title"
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
                <Label className="form-label" htmlFor="create-event-event_type">Etkinlik Tipi</Label>
                <Select inputId="create-event-event_type"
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
                <Label htmlFor="create-event-date">Etkinlik Tarihi</Label>
                <Flatpickr id="create-event-date"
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
                <Label className="form-label" htmlFor="create-event-description">Açıklama</Label>
                <Input id="create-event-description"
                  type="textarea"
                  rows="3"
                  {...formik.getFieldProps('description')}
                />
              </div>
            </Col>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="create-event-location">Konum</Label>
                <Input id="create-event-location"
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
                <Label className="form-label" htmlFor="create-event-status">Durum</Label>
                <Input id="create-event-status"
                  type="select"
                  name="status"
                  {...formik.getFieldProps('status')}
                >
                  <option value="Planlandı">Planlandı</option>
                  <option value="Devam Ediyor">Devam Ediyor</option><option value="Bekliyor">Bekliyor</option><option value="Gecikti">Gecikti</option><option value="Tamamlandı">Tamamlandı</option>
                  <option value="İptal Edildi">İptal Edildi</option>
                </Input>
              </div>
            </Col>
            <Col md={6}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="create-event-customer_id">Müşteri</Label>
                <QuickCreateSelect pb={pb} kind="customers" isDisabled={formik.isSubmitting || !mayRead(pb,'customers')} inputId="create-event-customer_id"
                  name="customer_id"
                  options={relatedData.customers}
                  className="basic-single"
                  classNamePrefix="select"
                  value={formik.values.customer_id}
                  onChange={(selectedOption) => formik.setFieldValue('customer_id', selectedOption)}
                  placeholder="Müşteri Seçiniz..."
                />
              </div>
            </Col>
          </Row>
          <Row>
            <Col md={3}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="create-event-service_id">Hizmet</Label>
                <QuickCreateSelect pb={pb} kind="services" isDisabled={formik.isSubmitting || !mayRead(pb,'calendar')} inputId="create-event-service_id"
                  name="service_id"
                  options={relatedData.services}
                  className="basic-single"
                  classNamePrefix="select"
                  value={formik.values.service_id}
                  onChange={(selectedOption) => formik.setFieldValue('service_id', selectedOption)}
                  placeholder="Hizmet Seçiniz..."
                />
              </div>
            </Col>
            <Col md={3}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="create-event-product_id">Ürün</Label>
                <QuickCreateSelect pb={pb} kind="products" isDisabled={formik.isSubmitting || !mayRead(pb,'products')} inputId="create-event-product_id"
                  name="product_id"
                  options={relatedData.products}
                  className="basic-single"
                  classNamePrefix="select"
                  value={formik.values.product_id}
                  onChange={(selectedOption) => formik.setFieldValue('product_id', selectedOption)}
                  placeholder="Ürün Seçiniz..."
                />
              </div>
            </Col>
            <Col md={3}>
              <div className="mb-3">
                <Label className="form-label" htmlFor="create-event-invoice_id">Teklif</Label>
                <Select isDisabled={formik.isSubmitting || !mayRead(pb,'invoices')} inputId="create-event-invoice_id"
                  name="invoice_id"
                  options={relatedData.invoices}
                  className="basic-single"
                  classNamePrefix="select"
                  value={formik.values.invoice_id}
                  onChange={(selectedOption) => formik.setFieldValue('invoice_id', selectedOption)}
                  placeholder="Teklif Seçiniz..."
                />
              </div>
            </Col>
          </Row>
          {formik.values.status === 'İptal Edildi' && <div className="mb-3"><Label htmlFor="new-event-cancel-reason">İptal nedeni</Label><Input id="new-event-cancel-reason" type="textarea" maxLength={1000} {...formik.getFieldProps('cancellation_reason')}/></div>}
          <Row className="mt-2">
            <Col xs={12}>
              <div className="d-flex gap-2 justify-content-end">
                <Button type="submit" color="success" disabled={formik.isSubmitting}>
                  Etkinlik Oluştur
                </Button>
              </div>
            </Col>
          </Row>
        </Form>
      </ModalBody>
    </Modal>
  );
};

export default CreateEventModal;
