import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Container, Row, Col, Card, CardBody, CardHeader, Form,
  Label, Input, Button, Nav, NavItem, NavLink, TabContent, TabPane,
  UncontrolledAlert, Progress, UncontrolledDropdown, DropdownToggle,
  DropdownMenu, DropdownItem
} from "reactstrap";
import Select from "react-select";
import { useFormik } from "formik";
import * as Yup from "yup";
import CountUp from "react-countup";
import { usePocketBase } from "../../../PocketBaseContext";
import BreadCrumb from "../../../Components/Common/BreadCrumb";

import Dropzone from "react-dropzone";
import CustomerInvoices from './CustomerInvoices';
import CustomerPersonnel from './CustomerPersonnel';
import CustomerEvents from './CustomerEvents';

const CustomerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const pb = usePocketBase();
  const [activeTab, setActiveTab] = useState("1");
  const [personnel, setPersonnel] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [stats, setStats] = useState({
    totalInvoices: 0,
    totalEvents: 0,
    totalReports: 0,
    lastActivity: null
  });
  const [alert, setAlert] = useState({ show: false, color: "", message: "" });

  const validationSchema = Yup.object({
    name: Yup.string().required("Müşteri adı gereklidir"),
    customer_brand_description: Yup.string(),
    kurumsallik: Yup.string().required("Müşteri tipi gereklidir"),
  });

  const formik = useFormik({
    initialValues: {
      name: "",
      customer_brand_description: "",
      kurumsallik: "",
      customer_contact: [],
      pictures: [],
      bakim_raporlari: [],
      servis_formlari: [],
      fatura: [],
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        await pb.collection('customers').update(id, values);
        setAlert({
          show: true,
          color: "success",
          message: "Müşteri başarıyla güncellendi"
        });
        setIsEditing(false);
      } catch (error) {
        setAlert({
          show: true,
          color: "danger",
          message: "Güncelleme sırasında bir hata oluştu"
        });
      }
    },
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [customerData, personnelData, eventsData, invoicesData] = await Promise.all([
          pb.collection('customers').getOne(id, {
            expand: 'customer_contact,fatura'
          }),
          pb.collection('personel').getFullList(),
          pb.collection('events').getList(1, 50, {
            filter: `customer_id.id?="${id}"`,
            sort: '-created'
          }),
          pb.collection('invoices').getList(1, 50, {
            filter: `customer = "${id}"`,
            sort: '-created'
          })
        ]);
        
        formik.setValues({
          ...customerData,
          customer_contact: customerData.customer_contact || [],
        });
        setPersonnel(personnelData);
        
        // Calculate stats from actual data
        const activeEvents = eventsData.items.filter(event => new Date(event.end_date) >= new Date()).length;
        
        setStats({
          totalInvoices: invoicesData.items.length,
          totalEvents: activeEvents,
          totalReports: (customerData.bakim_raporlari?.length || 0) + (customerData.servis_formlari?.length || 0),
          lastActivity: customerData.updated
        });
        
        setLoading(false);
      } catch (error) {
        console.error("Veri yüklenirken hata:", error);
        setLoading(false);
      }
    };
    
    fetchData();
  }, [id]);

  const handleFileUpload = async (files, field) => {
    const formData = new FormData();
    files.forEach(file => formData.append(field, file));
    
    try {
      await pb.collection('customers').update(id, formData);
      setAlert({
        show: true,
        color: "success",
        message: "Dosyalar başarıyla yüklendi"
      });
    } catch (error) {
      setAlert({
        show: true,
        color: "danger",
        message: "Dosya yükleme sırasında hata oluştu"
      });
    }
  };

  const renderInput = (name, label, type = "text", options = null) => {
    if (!isEditing) {
      return (
        <div className="mb-3">
          <Label>{label}</Label>
          <div className="form-control bg-light">
            {type === "select" ? 
              options?.find(opt => opt.value === formik.values[name])?.label :
              formik.values[name]}
          </div>
        </div>
      );
    }

    if (type === "select") {
      return (
        <div className="mb-3">
          <Label htmlFor={name}>{label}</Label>
          <Select
            id={name}
            name={name}
            value={options?.find(opt => opt.value === formik.values[name])}
            onChange={(option) => formik.setFieldValue(name, option.value)}
            options={options}
          />
        </div>
      );
    }

    return (
      <div className="mb-3">
        <Label htmlFor={name}>{label}</Label>
        <Input
          id={name}
          name={name}
          type={type}
          value={formik.values[name]}
          onChange={formik.handleChange}
          disabled={!isEditing}
        />
      </div>
    );
  };

  const renderFiles = (field, files) => {
    return (
      <div className="list-group mt-4">
        {files?.map((file, index) => (
          <div key={index} className="list-group-item list-group-item-action">
            <div className="d-flex align-items-center">
              <div className="flex-shrink-0">
                <i className="ri-file-text-line fs-17 align-middle"></i>
              </div>
              <div className="flex-grow-1 ms-2">
                <h6 className="mb-1">{file}</h6>
              </div>
              {isEditing && (
                <div className="flex-shrink-0">
                  <UncontrolledDropdown>
                    <DropdownToggle tag="a" className="btn btn-icon btn-sm btn-ghost-secondary">
                      <i className="ri-more-2-fill"></i>
                    </DropdownToggle>
                    <DropdownMenu>
                      <DropdownItem>
                        <i className="ri-eye-fill align-bottom me-2 text-muted"></i>Görüntüle
                      </DropdownItem>
                      <DropdownItem>
                        <i className="ri-download-2-fill align-bottom me-2 text-muted"></i>İndir
                      </DropdownItem>
                      <DropdownItem divider />
                      <DropdownItem className="text-danger">
                        <i className="ri-delete-bin-fill align-bottom me-2 text-danger"></i>Sil
                      </DropdownItem>
                    </DropdownMenu>
                  </UncontrolledDropdown>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="page-content">
      <Container fluid>
        <BreadCrumb title={formik.values.name} pageTitle="Müşteri Detayı" />
        
        {alert.show && (
          <UncontrolledAlert color={alert.color}>
            {alert.message}
          </UncontrolledAlert>
        )}

        <Row>
          <Col lg={12}>
            <Card>
              <CardHeader className="border-0 align-items-center d-flex">
                <h4 className="card-title mb-0 flex-grow-1">Müşteri Özeti</h4>
                <div className="d-flex gap-1">
                  {isEditing ? (
                    <>
                      <Button color="success" size="sm" onClick={formik.handleSubmit}>
                        Kaydet
                      </Button>
                      <Button color="danger" size="sm" onClick={() => setIsEditing(false)}>
                        İptal
                      </Button>
                    </>
                  ) : (
                    <Button color="primary" size="sm" onClick={() => setIsEditing(true)}>
                      Düzenle
                    </Button>
                  )}
                  <Button color="light" size="sm" onClick={() => navigate("/reform-customers/list")}>
                    Geri
                  </Button>
                </div>
              </CardHeader>

              <CardHeader className="p-0 border-0 bg-light-subtle">
                <Row className="g-0 text-center">
                  <Col xs={6} sm={3}>
                    <div className="p-3 border border-dashed border-start-0">
                      <h5 className="mb-1">
                      <CountUp start={0} end={stats.totalInvoices} duration={2} />
                      </h5>
                      <p className="text-muted mb-0">Toplam Fatura</p>
                    </div>
                  </Col>
                  <Col xs={6} sm={3}>
                    <div className="p-3 border border-dashed border-start-0">
                      <h5 className="mb-1">
                        <CountUp start={0} end={stats.totalEvents} duration={2} /> 
                      </h5>
                      <p className="text-muted mb-0">Aktif Etkinlikler</p>
                    </div>
                  </Col>
                  <Col xs={6} sm={3}>
                    <div className="p-3 border border-dashed border-start-0">
                      <h5 className="mb-1">
                        <CountUp start={0} end={stats.totalReports} duration={2} />
                      </h5>
                      <p className="text-muted mb-0">Toplam Rapor</p>
                    </div>
                  </Col>
                  <Col xs={6} sm={3}>
                    <div className="p-3 border border-dashed border-start-0 border-end-0">
                      <h5 className="mb-1">
                        {new Date(stats.lastActivity).toLocaleDateString()}
                      </h5>
                      <p className="text-muted mb-0">Son Aktivite</p>
                    </div>
                  </Col>
                </Row>
              </CardHeader>

              <CardBody>
                <Nav tabs className="nav-tabs-custom">
                  <NavItem>
                    <NavLink
                      className={activeTab === "1" ? "active" : ""}
                      onClick={() => setActiveTab("1")}
                    >
                      Genel Bilgiler
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink
                      className={activeTab === "2" ? "active" : ""}
                      onClick={() => setActiveTab("2")}
                    >
                      Ekler
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink
                      className={activeTab === "3" ? "active" : ""}
                      onClick={() => setActiveTab("3")}
                    >
                      Raporlar
                    </NavLink>
                  </NavItem>
                  <NavItem>
                    <NavLink
                      className={activeTab === "4" ? "active" : ""}
                      onClick={() => setActiveTab("4")}
                    >
                      Etkinlikler
                    </NavLink>
                  </NavItem>
                </Nav>

                <TabContent activeTab={activeTab} className="pt-4">
                  <TabPane tabId="1">
                    <Row>
                      <Col lg={8}>
                        <Form>
                          <Row>
                            <Col md={6}>
                              {renderInput("name", "Müşteri Adı")}
                            </Col>
                            <Col md={6}>
                              {renderInput("kurumsallik", "Müşteri Tipi", "select", [
                                { value: "kurumsal", label: "Kurumsal" },
                                { value: "bireysel", label: "Bireysel" }
                              ])}
                            </Col>
                          </Row>
                          <Row>
                            <Col md={12}>
                              {renderInput("customer_brand_description", "Açıklama", "textarea")}
                            </Col>
                          </Row>
                        </Form>
                      </Col>
                      <Col lg={4}>
                        <CustomerPersonnel pb={pb} customerId={id} isEditing={isEditing} />
                        </Col>
                    </Row>
                  </TabPane>

                  <TabPane tabId="2">
                    <Row>
                      <Col lg={12}>
                        <Card>
                          <CardHeader>
                            <h5 className="card-title mb-0">Dosyalar</h5>
                          </CardHeader>
                          <CardBody>
                            {isEditing && (
                              <Dropzone onDrop={(files) => handleFileUpload(files, "pictures")}>
                                {({getRootProps, getInputProps}) => (
                                  <div {...getRootProps()} className="dropzone dz-clickable">
                                    <input {...getInputProps()} />
                                    <div className="dz-message needsclick">
                                      <div className="mb-3">
                                        <i className="display-4 text-muted ri-upload-cloud-2-fill" />
                                      </div>
                                      <h4>Dosyaları buraya sürükleyin veya yüklemek için tıklayın.</h4>
                                    </div>
                                  </div>
                                )}
                              </Dropzone>
                            )}
                            
                            {renderFiles("pictures", formik.values.pictures)}
                          </CardBody>
                        </Card>
                      </Col>
                    </Row>
                  </TabPane>

                  <TabPane tabId="3">
                    <Row>
                      <Col lg={12}>
                        <Card>
                          <CardHeader>
                            <h5 className="card-title mb-0">Servis ve Bakım Raporları</h5>
                          </CardHeader>
                          <CardBody>
                            <Row>
                              <Col md={6}>
                                <Card className="border">
                                  <CardBody>
                                    <h5 className="card-title mb-3">Bakım Raporları</h5>
                                    {isEditing && (
                                      <Dropzone onDrop={(files) => handleFileUpload(files, "bakim_raporlari")}>
                                        {({getRootProps, getInputProps}) => (
                                          <div {...getRootProps()} className="dropzone dz-clickable">
                                            <input {...getInputProps()} />
                                            <div className="dz-message needsclick">
                                              <div className="mb-3">
                                                <i className="display-4 text-muted ri-upload-cloud-2-fill" />
                                              </div>
                                              <h4>Bakım raporlarını yükleyin</h4>
                                            </div>
                                          </div>
                                        )}
                                      </Dropzone>
                                    )}
                                    {renderFiles("bakim_raporlari", formik.values.bakim_raporlari)}
                                  </CardBody>
                                </Card>
                              </Col>

                              <Col md={6}>
                                <Card className="border">
                                  <CardBody>
                                    <h5 className="card-title mb-3">Servis Formları</h5>
                                    {isEditing && (
                                      <Dropzone onDrop={(files) => handleFileUpload(files, "servis_formlari")}>
                                        {({getRootProps, getInputProps}) => (
                                          <div {...getRootProps()} className="dropzone dz-clickable">
                                            <input {...getInputProps()} />
                                            <div className="dz-message needsclick">
                                              <div className="mb-3">
                                                <i className="display-4 text-muted ri-upload-cloud-2-fill" />
                                              </div>
                                              <h4>Servis formlarını yükleyin</h4>
                                            </div>
                                          </div>
                                        )}
                                      </Dropzone>
                                    )}
                                    {renderFiles("servis_formlari", formik.values.servis_formlari)}
                                  </CardBody>
                                </Card>
                              </Col>
                            </Row>

                            <Row className="mt-4">
                              <Col lg={12}>
                                <h5 className="card-title mb-4">Rapor İstatistikleri</h5>
                                <div>
                                  <div className="d-flex mb-4">
                                    <div className="flex-grow-1">
                                      <h6 className="mb-0">Bakım Raporları</h6>
                                      <p className="text-muted mb-2">{formik.values.bakim_raporlari?.length || 0} adet</p>
                                    </div>
                                    <div className="flex-shrink-0">
                                      <Progress
                                        value={formik.values.bakim_raporlari?.length || 0}
                                        max={10}
                                        color="primary"
                                        className="progress-sm"
                                      />
                                    </div>
                                  </div>
                                  <div className="d-flex mb-4">
                                    <div className="flex-grow-1">
                                      <h6 className="mb-0">Servis Formları</h6>
                                      <p className="text-muted mb-2">{formik.values.servis_formlari?.length || 0} adet</p>
                                    </div>
                                    <div className="flex-shrink-0">
                                      <Progress
                                        value={formik.values.servis_formlari?.length || 0}
                                        max={10}
                                        color="success"
                                        className="progress-sm"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </Col>
                            </Row>
                          </CardBody>
                        </Card>
                      </Col>
                    </Row>
                  </TabPane>

                  <TabPane tabId="4">
                    <Row>
                        <Col>
                        <CustomerEvents pb={pb} customerId={id} />
                        </Col>
                    </Row>
                    </TabPane>
                    <TabPane tabId="5">
                    <Row>
                        <Col>
                        <CustomerInvoices pb={pb} customerId={id} />
                        </Col>
                    </Row>
                    </TabPane>
                </TabContent>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default CustomerDetails;