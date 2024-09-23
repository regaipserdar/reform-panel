import React, { useState, useContext, useEffect } from "react";
import { useNavigate , Link} from "react-router-dom";
import { Card, CardBody, Col, Container, Form, Input, Label, Row, FormFeedback, CardHeader } from "reactstrap";
import Select from "react-select";
import { useFormik } from "formik";
import * as Yup from "yup";
import { PocketBaseContext } from '../../../PocketBaseContext';
import BreadCrumb from "../../../Components/Common/BreadCrumb";
import Dropzone from "react-dropzone";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import ClassicEditor from "@ckeditor/ckeditor5-build-classic";

const ProductAdd = () => {
document.title = "Products | Reform Panel";
  const navigate = useNavigate();
  const pb = useContext(PocketBaseContext);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [supplierOptions, setSupplierOptions] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      const records = await pb.collection('supplier').getFullList({
        sort: 'supplier_name',
      });
      setSupplierOptions(records.map(supplier => ({
        value: supplier.id,
        label: supplier.supplier_name
      })));
    } catch (error) {
      console.error("Tedarikçiler getirilirken hata oluştu:", error);
    }
  };

  const validation = useFormik({
    // Formik konfigürasyonu
    initialValues: {
      product_name: "",
      product_code: "",
      stock_quantity: "",
      kdv_vat_rate: "",
      currency: "TL",
      purchase_price_excl_vat: "",
      purchase_price_incl_vat: "",
      sales_price_excl_vat: "",
      sales_price_incl_vat: "",
      description: "",
      additional_information: "",
      supplier: "",
    },
    validationSchema: Yup.object({
      product_name: Yup.string().required("Ürün adı gereklidir"),
      product_code: Yup.string().required("Ürün kodu gereklidir"),
      stock_quantity: Yup.number().required("Stok miktarı gereklidir"),
      kdv_vat_rate: Yup.number().required("KDV oranı gereklidir"),
      currency: Yup.string().required("Para birimi gereklidir"),
      purchase_price_excl_vat: Yup.number().required("KDV hariç alış fiyatı gereklidir"),
      purchase_price_incl_vat: Yup.number().required("KDV dahil alış fiyatı gereklidir"),
      sales_price_excl_vat: Yup.number().required("KDV hariç satış fiyatı gereklidir"),
      sales_price_incl_vat: Yup.number().required("KDV dahil satış fiyatı gereklidir"),
    }),
    onSubmit: async (values) => {
        try {
          const formData = new FormData();
          
          // Form verilerini ekleyin
          Object.keys(values).forEach(key => {
            if (values[key] !== null && values[key] !== undefined) {
              formData.append(key, values[key]);
            }
          });
  
          // Tedarikçi ekleyin
          if (selectedSupplier) {
            formData.append("supplier", selectedSupplier.value);
          }
  
          // Dosya ekleyin (eğer seçildiyse)
          if (selectedFiles.length > 0) {
            formData.append("picture", selectedFiles[0], selectedFiles[0].name);
          }
  
          // PocketBase'e kayıt oluşturma isteği gönderin
          const record = await pb.collection('products').create(formData);
  
          console.log("Ürün başarıyla eklendi:", record);
  
          navigate("/reform-products/list");
        } catch (error) {
          console.error("Ürün eklenirken hata oluştu:", error);
          // Hata detaylarını göster
          if (error.data && error.data.data) {
            console.error("Hata detayları:", error.data.data);
          }
        }
      }
    });
  const handleAcceptedFiles = (files) => {
    files.map(file => Object.assign(file, {
      preview: URL.createObjectURL(file),
      formattedSize: formatBytes(file.size)
    }));
    setSelectedFiles(files);
  };

  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB", "ZB", "YB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
  };

  return (
    <React.Fragment>
      <div className="page-content">
        <Container fluid>
          <BreadCrumb title="Ürün Ekle" pageTitle="Ürünler" />
          <Form onSubmit={validation.handleSubmit}>
            <Row>
              <Col lg={8}>
                <Card>
                  <CardBody>
                    <h4 className="card-title mb-4">Ürün Bilgileri</h4>
                    <Row>
                      <Col md={6}>
                        <div className="mb-3">
                          <Label htmlFor="product_name" className="form-label">Ürün Adı</Label>
                          <Input
                            type="text"
                            className="form-control"
                            id="product_name"
                            placeholder="Ürün adını girin"
                            {...validation.getFieldProps('product_name')}
                            invalid={validation.touched.product_name && validation.errors.product_name ? true : false}
                          />
                          {validation.touched.product_name && validation.errors.product_name ? (
                            <FormFeedback type="invalid">{validation.errors.product_name}</FormFeedback>
                          ) : null}
                        </div>
                      </Col>
                      <Col md={6}>
                        <div className="mb-3">
                          <Label htmlFor="product_code" className="form-label">Ürün Kodu</Label>
                          <Input
                            type="text"
                            className="form-control"
                            id="product_code"
                            placeholder="Ürün kodunu girin"
                            {...validation.getFieldProps('product_code')}
                            invalid={validation.touched.product_code && validation.errors.product_code ? true : false}
                          />
                          {validation.touched.product_code && validation.errors.product_code ? (
                            <FormFeedback type="invalid">{validation.errors.product_code}</FormFeedback>
                          ) : null}
                        </div>
                      </Col>
                    </Row>
                    <Row>
                      <Col md={12}>
                        <div className="mb-3">
                          <Label htmlFor="description" className="form-label">Ürün Açıklaması</Label>
                          <CKEditor
                            editor={ClassicEditor}
                            data={validation.values.description}
                            onChange={(event, editor) => {
                              validation.setFieldValue('description', editor.getData());
                            }}
                          />
                        </div>
                      </Col>
                    </Row>
                    <Row>
                      <Col md={12}>
                        <div className="mb-3">
                          <Label className="form-label">Ürün Görseli</Label>
                          <Dropzone
                            onDrop={acceptedFiles => {
                              handleAcceptedFiles(acceptedFiles);
                            }}
                          >
                            {({getRootProps, getInputProps}) => (
                              <div className="dropzone dz-clickable">
                                <div
                                  className="dz-message needsclick"
                                  {...getRootProps()}
                                >
                                  <div className="mb-3">
                                    <i className="display-4 text-muted ri-upload-cloud-2-fill" />
                                  </div>
                                  <h4>Dosyaları buraya bırakın veya yüklemek için tıklayın.</h4>
                                  <span className="badge border border-danger text-danger">Maximum Resim Boyutu 5 MB(Megabyte)</span>
                                </div>
                              </div>
                            )}
                          </Dropzone>
                          <div className="list-unstyled mb-0" id="file-previews">
                            {selectedFiles.map((f, i) => {
                              return (
                                <Card
                                  className="mt-1 mb-0 shadow-none border dz-processing dz-image-preview dz-success dz-complete"
                                  key={i + "-file"}
                                >
                                  <div className="p-2">
                                    <Row className="align-items-center">
                                      <Col className="col-auto">
                                        <img
                                          data-dz-thumbnail=""
                                          height="80"
                                          className="avatar-sm rounded bg-light"
                                          alt={f.name}
                                          src={f.preview}
                                        />
                                      </Col>
                                      <Col>
                                        <Link
                                          to="#"
                                          className="text-muted font-weight-bold"
                                        >
                                          {f.name}
                                        </Link>
                                        <p className="mb-0">
                                          <strong>{f.formattedSize}</strong>
                                        </p>
                                      </Col>
                                    </Row>
                                  </div>
                                </Card>
                              );
                            })}
                          </div>
                        </div>
                      </Col>
                      <Card>
      <CardBody>
        <h4 className="card-title mb-4">Fiyatlandırma</h4>
        <Row>
          <Col md={6}>
            <div className="mb-3">
              <Label htmlFor="purchase_price_excl_vat" className="form-label">Alış Fiyatı (KDV Hariç)</Label>
              <Input
                type="number"
                className="form-control"
                id="purchase_price_excl_vat"
                placeholder="Alış fiyatını girin"
                {...validation.getFieldProps('purchase_price_excl_vat')}
                invalid={validation.touched.purchase_price_excl_vat && validation.errors.purchase_price_excl_vat ? true : false}
              />
              {validation.touched.purchase_price_excl_vat && validation.errors.purchase_price_excl_vat ? (
                <FormFeedback type="invalid">{validation.errors.purchase_price_excl_vat}</FormFeedback>
              ) : null}
            </div>
          </Col>
          <Col md={6}>
            <div className="mb-3">
              <Label htmlFor="purchase_price_incl_vat" className="form-label">Alış Fiyatı (KDV Dahil)</Label>
              <Input
                type="number"
                className="form-control"
                id="purchase_price_incl_vat"
                placeholder="Alış fiyatını girin"
                {...validation.getFieldProps('purchase_price_incl_vat')}
                invalid={validation.touched.purchase_price_incl_vat && validation.errors.purchase_price_incl_vat ? true : false}
              />
              {validation.touched.purchase_price_incl_vat && validation.errors.purchase_price_incl_vat ? (
                <FormFeedback type="invalid">{validation.errors.purchase_price_incl_vat}</FormFeedback>
              ) : null}
            </div>
          </Col>
        </Row>
        <Row>
          <Col md={6}>
            <div className="mb-3">
              <Label htmlFor="sales_price_excl_vat" className="form-label">Satış Fiyatı (KDV Hariç)</Label>
              <Input
                type="number"
                className="form-control"
                id="sales_price_excl_vat"
                placeholder="Satış fiyatını girin"
                {...validation.getFieldProps('sales_price_excl_vat')}
                invalid={validation.touched.sales_price_excl_vat && validation.errors.sales_price_excl_vat ? true : false}
              />
              {validation.touched.sales_price_excl_vat && validation.errors.sales_price_excl_vat ? (
                <FormFeedback type="invalid">{validation.errors.sales_price_excl_vat}</FormFeedback>
              ) : null}
            </div>
          </Col>
          <Col md={6}>
            <div className="mb-3">
              <Label htmlFor="sales_price_incl_vat" className="form-label">Satış Fiyatı (KDV Dahil)</Label>
              <Input
                type="number"
                className="form-control"
                id="sales_price_incl_vat"
                placeholder="Satış fiyatını girin"
                {...validation.getFieldProps('sales_price_incl_vat')}
                invalid={validation.touched.sales_price_incl_vat && validation.errors.sales_price_incl_vat ? true : false}
              />
              {validation.touched.sales_price_incl_vat && validation.errors.sales_price_incl_vat ? (
                <FormFeedback type="invalid">{validation.errors.sales_price_incl_vat}</FormFeedback>
              ) : null}
            </div>
          </Col>
        </Row>
      </CardBody>
    </Card>
                    </Row>
                  </CardBody>
                </Card>
              </Col>
              <Col lg={4}>
                <Card>
                  <CardBody>
                    <h4 className="card-title mb-4">Stok Bilgisi</h4>
                    <div className="mb-3">
                      <Label htmlFor="stock_quantity" className="form-label">Stok Miktarı</Label>
                      <Input
                        type="number"
                        className="form-control"
                        id="stock_quantity"
                        placeholder="Stok miktarını girin"
                        {...validation.getFieldProps('stock_quantity')}
                        invalid={validation.touched.stock_quantity && validation.errors.stock_quantity ? true : false}
                      />
                      {validation.touched.stock_quantity && validation.errors.stock_quantity ? (
                        <FormFeedback type="invalid">{validation.errors.stock_quantity}</FormFeedback>
                      ) : null}
                    </div>
                  </CardBody>
                </Card>
                <Card>
                  <CardBody>
                    <h4 className="card-title mb-4">KDV ve Para Birimi</h4>
                    <div className="mb-3">
                      <Label htmlFor="kdv_vat_rate" className="form-label">KDV Oranı (%)</Label>
                      <Input
                        type="number"
                        className="form-control"
                        id="kdv_vat_rate"
                        placeholder="KDV oranını girin"
                        {...validation.getFieldProps('kdv_vat_rate')}
                        invalid={validation.touched.kdv_vat_rate && validation.errors.kdv_vat_rate ? true : false}
                      />
                      {validation.touched.kdv_vat_rate && validation.errors.kdv_vat_rate ? (
                        <FormFeedback type="invalid">{validation.errors.kdv_vat_rate}</FormFeedback>
                      ) : null}
                    </div>
                    <div className="mb-3">
                      <Label htmlFor="currency" className="form-label">Para Birimi</Label>
                      <Input
                        type="select"
                        className="form-select"
                        id="currency"
                        {...validation.getFieldProps('currency')}
                        invalid={validation.touched.currency && validation.errors.currency ? true : false}
                      >
                        <option value="TL">TL</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                      </Input>
                      {validation.touched.currency && validation.errors.currency ? (
                        <FormFeedback type="invalid">{validation.errors.currency}</FormFeedback>
                      ) : null}
                    </div>
                  </CardBody>
                </Card>
                <Card>
                  <CardBody>
                    <h4 className="card-title mb-4">Tedarikçi</h4>
                    <div className="mb-3">
                      <Label htmlFor="supplier" className="form-label">Tedarikçi Seçin</Label>
                      <Select
                        id="supplier"
                        value={selectedSupplier}
                        onChange={setSelectedSupplier}
                        options={supplierOptions}
                        className="react-select"
                        classNamePrefix="select"
                      />
                    </div>
                  </CardBody>
                </Card>
                <Card>
                  <CardBody>
                    <h4 className="card-title mb-4">Ek Bilgiler</h4>
                    <div className="mb-3">
                      <Label htmlFor="additional_information" className="form-label">Ek Bilgiler</Label>
                      <Input
                        type="textarea"
                        className="form-control"
                        id="additional_information"
                        rows="3"
                        placeholder="Ek bilgileri girin"
                        {...validation.getFieldProps('additional_information')}
                      />
                    </div>
                  </CardBody>
                </Card>
                <Col>
                <div className="d-grid gap-2">
                  <button type="submit" size="lg" className="btn btn-primary">
                    Ürün Ekle
                  </button>
                </div>
              </Col>
              </Col>
            </Row>
          </Form>
        </Container>
      </div>
    </React.Fragment>
  );
};

export default ProductAdd;