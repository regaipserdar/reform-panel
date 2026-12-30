import {mayRead,mayWrite} from '../../../access';
import React, { useEffect, useState, useCallback } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  CardBody,
  Input,
  Button,
  Table,
  UncontrolledDropdown,
  UncontrolledAlert,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
  Modal,
  ModalBody,
  ModalFooter
} from "reactstrap";
import { Link, useNavigate } from "react-router-dom";
import Select from '../../../Components/Common/TurkishSelect';
import { usePocketBase } from "../../../PocketBaseContext";
import BreadCrumb from "../../../Components/Common/BreadCrumb";
import DeleteModal from "../../../Components/Common/DeleteModal";
import debounce from 'lodash.debounce';

const ReformProductList = () => {
  document.title = "Ürünler | Reform Panel";
  
  const pb = usePocketBase();
  const canEdit=mayWrite(pb,'products');
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState(false);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({
    search: "",
    category: "",
    supplier: "",
  });
  const [sortField, setSortField] = useState("created");
  const [sortOrder, setSortOrder] = useState("desc");
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [alert, setAlert] = useState({ show: false, color: "", message: "" });

  useEffect(() => {
    fetchSuppliers();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      let filter = "";
      if (filters.search) {
        filter += `(product_name ~ ${JSON.stringify(filters.search)} || product_code ~ ${JSON.stringify(filters.search)})`;
      }
      if (filters.category) {
        filter += filter ? ` && ` : '';
        filter += `category_relation.id ?~ "${filters.category}"`;
      }
      if (filters.supplier) {
        filter += filter ? ` && ` : '';
        filter += `supplier = "${filters.supplier}"`;
      }
      
      const resultList = await pb.collection('products').getList(page, 25, {
        sort: `${sortOrder === "desc" ? "-" : ""}${sortField}`,
        expand: 'supplier,category_relation',
        filter: filter,
      });
      setTotal(resultList.totalItems);
      if (page > 1 && !resultList.items.length) setPage(Math.max(1,resultList.totalPages));
      setProducts(resultList.items);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching products:", error);
      setLoading(false);
    }
  };

  const debouncedFetchProducts = useCallback(debounce(fetchProducts, 220), [filters, sortField, sortOrder, page]);

  useEffect(() => {
    debouncedFetchProducts();
    return () => debouncedFetchProducts.cancel();
  }, [debouncedFetchProducts]);

  const fetchSuppliers = async () => {
    if(!mayRead(pb,'suppliers'))return;
    try {
      const resultList = await pb.collection('supplier').getList(1, 50, {
        sort: 'supplier_name',
      });
      setSuppliers(resultList.items);
    } catch (error) {
      console.error("Error fetching suppliers:", error);
    }
  };

  const fetchCategories = async () => {
    try {
      const items = await pb.collection('category').getFullList( {
        sort: 'category_type',
      });
      setCategories(items);
    } catch (error) {
      console.error("Error fetching categories:", error);
    }
  };

  const handleFilterChange = (filterName, value) => {
    setPage(1);
    setSelectedProducts([]);
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const handleDeleteProduct = async () => {
    if(!canEdit)return;
    if (productToDelete) {
      try {
        await pb.collection('products').delete(productToDelete.id);
        setDeleteModal(false);
        fetchProducts();
      } catch (error) {
        console.error("Error deleting product:", error);
      }
    }
  };

  const handleSelectProduct = (productId) => {
    setSelectedProducts(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleEditSelected = () => {
    if (selectedProducts.length === 1) {
      navigate(`/reform-products/detail/${selectedProducts[0]}`);
    } else if (selectedProducts.length > 1) {
      setAlert({
        show: true,
        color: "warning",
        message: "Lütfen düzenlemek için sadece bir ürün seçin."
      });
    } else {
      setAlert({
        show: true,
        color: "info",
        message: "Lütfen düzenlemek için bir ürün seçin."
      });
    }
  };

  const handleSelectAllProducts = (e) => {
    if (e.target.checked) {
      setSelectedProducts(products.map(product => product.id));
    } else {
      setSelectedProducts([]);
    }
  };

  const handleBulkDelete = async () => {
    if(!canEdit)return;
    try {
      await Promise.all(selectedProducts.map(id => pb.collection('products').delete(id)));
      fetchProducts();
      setSelectedProducts([]);
      setBulkDeleteModal(false);
    } catch (error) {
      console.error("Error deleting products:", error);
    }
  };

  const handleSort = (field) => {
    if (field === sortField) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const handleRowClick = (productId) => {
    navigate(`/reform-products/detail/${productId}`);
  };

  const closeAlert = () => {
    setAlert({ show: false, color: "", message: "" });
  };

  return (
    <div className="page-content">
      <Container fluid>
        <BreadCrumb title="Ürünler" pageTitle="Ürünler" />
        {alert.show && (
          <UncontrolledAlert color={alert.color} toggle={closeAlert}>
            {alert.message}
          </UncontrolledAlert>
        )}
        <Row>
          <Col xs={12}>
            <Card>
              <CardBody>
                <div className="records-tools">
                  <div className="search-box">
                      <Input
                        type="text"
                        className="form-control search"
                        placeholder="Ürün ara…"
                        value={filters.search}
                        onChange={(e) => handleFilterChange("search", e.target.value)}
                      />
                      <i className="ri-search-line search-icon"></i>
                    </div>
                  <Select
                    value={categories.filter(c=>c.id === filters.category).map(c=>({value:c.id,label:c.brand_name || c.category_type.join(", ")}))[0] || null}
                    onChange={(selected) => handleFilterChange("category", selected ? selected.value : "")}
                    options={[
                      { value: "", label: "Tüm kategoriler" },
                      ...categories.map(category => ({
                        value: category.id,
                        label: category.brand_name || category.category_type.join(", ")
                      }))
                    ]}
                    placeholder="Kategori"
                    isClearable
                  />
                  <Select
                    value={suppliers.filter(c=>c.id === filters.supplier).map(c=>({value:c.id,label:c.supplier_name}))[0] || null}
                    onChange={(selected) => handleFilterChange("supplier", selected ? selected.value : "")}
                    options={[
                      { value: "", label: "Tüm tedarikçiler" },
                      ...suppliers.map(supplier => ({
                        value: supplier.id,
                        label: supplier.supplier_name
                      }))
                    ]}
                    placeholder="Tedarikçi"
                    isClearable
                  />
                  <div hidden={!canEdit} className="records-actions">{selectedProducts.length > 0 && (
                      <>
                        <Button color="danger" className="me-2" onClick={() => setBulkDeleteModal(true)}>
                          <i className="ri-delete-bin-line align-bottom me-1"></i> Seçilenleri sil
                        </Button>
                        <Button color="primary" className="me-2" onClick={handleEditSelected}>
                          <i className="ri-edit-line align-bottom me-1"></i> Seçilenleri düzenle
                        </Button>
                      </>
                    )}
                    <Link to="/reform-products/add" className="btn btn-success">
                      <i className="ri-add-line align-bottom me-1"></i> Ürün ekle
                    </Link></div>
                </div>
                <div className={"table-responsive records-table products-table"+(expanded?"":" brief")}>
                  <Table className="table-hover table-nowrap mb-0 align-middle">
                    <thead className="table-light text-muted">
                      <tr>
                        <th scope="col" style={{ width: "46px" }}>
                          <div className="form-check">
                            <Input 
                              className="form-check-input" 
                              disabled={!canEdit} type="checkbox" aria-label="Kayıt seç"
                              id="checkAll" 
                              onChange={handleSelectAllProducts}
                              checked={selectedProducts.length === products.length && products.length > 0}
                            />
                          </div>
                        </th>
                        <th>Görsel</th>
                        <th onClick={() => handleSort("product_name")}>Ürün adı</th>
                        <th onClick={() => handleSort("product_code")}>Ürün kodu</th>
                        <th onClick={() => handleSort("stock_quantity")}>Stok</th>
                        <th onClick={() => handleSort("kdv_vat_rate")}>KDV oranı</th>
                        <th onClick={() => handleSort("currency")}>Para birimi</th>
                        <th onClick={() => handleSort("purchase_price_excl_vat")}>Alış (KDV hariç)</th>
                        <th onClick={() => handleSort("purchase_price_incl_vat")}>Alış (KDV dahil)</th>
                        <th onClick={() => handleSort("sales_price_excl_vat")}>Satış (KDV hariç)</th>
                        <th onClick={() => handleSort("sales_price_incl_vat")}>Satış (KDV dahil)</th>
                        <th>Tedarikçi</th>
                        <th>Kategori</th>
                        <th onClick={() => handleSort("created")}>Oluşturulma tarihi</th>
                        <th onClick={() => handleSort("updated")}>Son güncelleme</th>
                        <th>İşlemler</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product.id} onClick={() => handleRowClick(product.id)} style={{cursor: 'pointer'}}>
                          <th scope="row" onClick={(e) => e.stopPropagation()}>
                            <div className="form-check">
                              <Input 
                                className="form-check-input" 
                                disabled={!canEdit} type="checkbox" aria-label="Kayıt seç"
                                onChange={() => handleSelectProduct(product.id)}
                                checked={selectedProducts.includes(product.id)}
                              />
                            </div>
                          </th>
                          <td>
                            {product.picture?.length ? <img src={pb.getFileUrl(product, product.picture)} alt="" width="50" height="50" /> : <i className="ri-image-line text-muted fs-20" aria-label="Görsel yok" />}
                          </td>
                          <td>{product.product_name}</td>
                          <td>{product.product_code}</td>
                          <td>{product.stock_quantity}</td>
                          <td>{product.kdv_vat_rate}%</td>
                          <td>{product.currency}</td>
                          <td>{product.purchase_price_excl_vat}</td>
                          <td>{product.purchase_price_incl_vat}</td>
                          <td>{product.sales_price_excl_vat}</td>
                          <td>{Number(product.sales_price_incl_vat).toLocaleString('tr-TR',{minimumFractionDigits:2})} {product.currency}</td>
                          <td>{product.expand?.supplier?.supplier_name}</td>
                          <td>{product.expand?.category_relation?.map(cat => cat.brand_name || cat.category_type.join(", ")).join(", ")}</td>
                          <td>{new Date(product.created).toLocaleString('tr-TR')}</td>
                          <td>{new Date(product.updated).toLocaleString('tr-TR')}</td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <UncontrolledDropdown>
                              <DropdownToggle tag="button" aria-label="Kayıt işlemleri" className="btn btn-soft-secondary btn-sm">
                                <i className="ri-more-fill" />
                              </DropdownToggle>
                              <DropdownMenu className="dropdown-menu-end">
                                <DropdownItem tag={Link} to={`/reform-products/detail/${product.id}`}>
                                  <i className="ri-eye-fill align-bottom me-2 text-muted"></i> Görüntüle
                                </DropdownItem>
                                <DropdownItem hidden={!canEdit} tag={Link} to={`/reform-products/detail/${product.id}`}>
                                  <i className="ri-pencil-fill align-bottom me-2 text-muted"></i> Düzenle
                                </DropdownItem>
                                <DropdownItem hidden={!canEdit} divider />
                                <DropdownItem hidden={!canEdit} href="#" onClick={(e) => {
                                  e.preventDefault();
                                  setProductToDelete(product);
                                  setDeleteModal(true);
                                }}>
                                  <i className="ri-delete-bin-fill align-bottom me-2 text-muted"></i> Sil
                                </DropdownItem>
                              </DropdownMenu>
                            </UncontrolledDropdown>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
                <div className="records-foot">
                  <span>{loading ? "Yükleniyor…" : total ? `${total} kayıt` : "Kayıt bulunamadı"}</span>
                  <button className="btn btn-link btn-sm" onClick={()=>setExpanded(!expanded)} aria-pressed={expanded}>
                    <i className="ri-layout-column-line me-1" />{expanded ? 'Özet görünüm' : 'Tüm sütunlar'}
                  </button>
                  {total>25 && <div>
                    <button className="btn btn-light btn-sm" disabled={page<=1} onClick={()=>{setSelectedProducts([]);setPage(page-1);}}>Önceki</button>
                    <span className="mx-2">{page} / {Math.ceil(total/25)}</span>
                    <button className="btn btn-light btn-sm" disabled={page*25>=total} onClick={()=>{setSelectedProducts([]);setPage(page+1);}}>Sonraki</button>
                  </div>}
                </div>
              </CardBody>
            </Card>
          </Col>
        </Row>
      </Container>
      <DeleteModal
        show={deleteModal && canEdit}
        onDeleteClick={handleDeleteProduct}
        onCloseClick={() => setDeleteModal(false)}
      />
      <Modal isOpen={bulkDeleteModal && canEdit} toggle={() => setBulkDeleteModal(!bulkDeleteModal)}>
        <ModalBody>
          Seçili ürünleri silmek istediğinizden emin misiniz?
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" onClick={() => setBulkDeleteModal(false)}>İptal</Button>
          <Button color="danger" onClick={handleBulkDelete}>Sil</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

export default ReformProductList;