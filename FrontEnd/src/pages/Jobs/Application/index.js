import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Card,
  CardBody,
  CardHeader,
  Col,
  Container,
  Form,
  Input,
  Row,
  UncontrolledTooltip,
  Modal,
  Button,
} from "reactstrap";
import Select from "react-select";
import DeleteModal from "../../../Components/Common/DeleteModal";
import BreadCrumb from "../../../Components/Common/BreadCrumb";
import TableContainer from "../../../Components/Common/TableContainer";
import { Link } from "react-router-dom";
import {
  ProductId,
  ProductName,
  ProductCode,
  StockQuantity,
  KdvVatRate,
  Currency,
  Price,
  Picture,
  Description,
  Supplier
} from "./productCol";
import { useSuppliers } from "./useSuppliers";
import { pb } from "../../../App";
import { applyFilter, search } from "./filterUtils";

const Application = () => {
  document.title = "Products | Reform Yangin";

  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const { suppliers, loading: suppliersLoading, error: suppliersError } = useSuppliers(pb);

  const [show, setShow] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteModalMulti, setDeleteModalMulti] = useState(false);

  const [filters, setFilters] = useState({
    search: '',
    stockStatus: { value: 'all', label: 'All Stock Status' },
    supplier: { value: 'all', label: 'All Suppliers' },
  });

  const handleClose = () => setShow(false);

  const onClickDelete = (product) => {
    setDeleteModal(true);
  };

  useEffect(() => {
    const fetchProducts = async () => {
      const fetchedProducts = await applyFilter({
        ...filters,
        stockStatus: filters.stockStatus.value,
        supplier: filters.supplier.value === 'all' ? null : filters.supplier.value,
      });
      setProducts(fetchedProducts);
      setFilteredProducts(fetchedProducts);
    };

    fetchProducts();
  }, [filters]);

  const handleSearch = (searchTerm) => {
    setFilters(prev => ({ ...prev, search: searchTerm }));
    const searchResults = search(products, searchTerm);
    setFilteredProducts(searchResults);
  };

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({ ...prev, [filterName]: value }));
  };

  const columns = useMemo(
    () => [
      {
        header: <input type="checkbox" className="form-check-input" id="checkBoxAll" />,
        cell: (cell) => {
          return <input type="checkbox" className="productCheckBox form-check-input" value={cell.getValue()} />;
        },
        id: '#',
        accessorKey: "id",
        enableColumnFilter: false,
        enableSorting: false,
      },
      {
        header: <th className="sort" data-sort="product_id">Product ID</th>,
        accessorKey: "id",
        enableColumnFilter: false,
        cell: (cell) => {
          return <ProductId {...cell} />;
        },
      },
      {
        header: <th className="sort" data-sort="product_name">Product Name</th>,
        accessorKey: "product_name",
        enableColumnFilter: false,
        cell: (cell) => {
          return <ProductName {...cell} />;
        },
      },
      {
        header: <th className="sort" data-sort="product_code">Product Code</th>,
        accessorKey: "product_code",
        enableColumnFilter: false,
        cell: (cell) => {
          return <ProductCode {...cell} />;
        },
      },
      {
        header: <th className="sort" data-sort="stock_quantity">Stock Quantity</th>,
        accessorKey: "stock_quantity",
        enableColumnFilter: false,
        cell: (cell) => {
          return <StockQuantity {...cell} />;
        },
      },
      {
        header: <th className="sort" data-sort="kdv_vat_rate">VAT Rate</th>,
        accessorKey: "kdv_vat_rate",
        enableColumnFilter: false,
        cell: (cell) => {
          return <KdvVatRate {...cell} />;
        },
      },
      {
        header: <th className="sort" data-sort="currency">Currency</th>,
        accessorKey: "currency",
        enableColumnFilter: false,
        cell: (cell) => {
          return <Currency {...cell} />;
        },
      },
      {
        header: <th className="sort" data-sort="sales_price_incl_vat">Sales Price (Incl. VAT)</th>,
        accessorKey: "sales_price_incl_vat",
        enableColumnFilter: false,
        cell: (cell) => {
          return <Price {...cell} />;
        },
      },
      {
        header: "Action",
        enableColumnFilter: false,
        cell: (cell) => {
          return (
            <div className="d-flex gap-3">
              <Link
                to="#"
                className="text-primary d-inline-block"
                onClick={() => {
                  const productData = cell.row.original;
                  handleViewProductClick(productData);
                }}
              >
                <i className="ri-eye-fill fs-16"></i>
              </Link>
              <Link
                to="#"
                className="text-success"
                onClick={() => {
                  const productData = cell.row.original;
                  handleUpdateProductClick(productData);
                }}
              >
                <i className="mdi mdi-pencil font-size-18" id="edittooltip" />
              </Link>
              <Link
                to="#"
                className="text-danger"
                onClick={() => {
                  const productData = cell.row.original;
                  onClickDelete(productData);
                }}
              >
                <i className="mdi mdi-delete font-size-18" id="deletetooltip" />
              </Link>
            </div>
          );
        },
      },
    ],
    []
  );

  if (suppliersLoading) return <div>Loading...</div>;
  if (suppliersError) return <div>Error loading suppliers: {suppliersError.message}</div>;

  const supplierOptions = [
    { label: "All Suppliers", value: "all" },
    ...suppliers.map(supplier => ({
      label: supplier.supplier_name,
      value: supplier.id
    }))
  ];

  const stockStatusOptions = [
    { label: "All Stock Status", value: "all" },
    { label: "In Stock", value: "inStock" },
    { label: "Low Stock", value: "lowStock" },
    { label: "Out of Stock", value: "outOfStock" },
  ];

  return (
    <React.Fragment>
      <div className="page-content">
        <DeleteModal
          show={deleteModal}
          onCloseClick={() => setDeleteModal(false)}
        />
        <DeleteModal
          show={deleteModalMulti}
          onDeleteClick={() => {
            setDeleteModalMulti(false);
          }}
          onCloseClick={() => setDeleteModalMulti(false)}
        />
        <Container fluid>
          <BreadCrumb title="Products" pageTitle="Inventory" />
          <Row>
            <Col>
              <Card>
                <CardHeader className="border-0">
                  <div className="d-md-flex align-items-center">
                    <h5 className="card-title mb-3 mb-md-0 flex-grow-1">
                      Products
                    </h5>
                    <div className="flex-shrink-0">
                      <div className="d-flex gap-1 flex-wrap">
                        <Button
                          color="success"
                          type="button"
                          className="add-btn"
                          data-bs-toggle="modal"
                          id="create-btn"
                          data-bs-target="#showModal"
                        >
                          <i className="ri-add-line align-bottom me-1"></i>{" "}
                          Create Product
                        </Button>
                        <Button color="info" type="button">
                          <i className="ri-file-download-line align-bottom me-1"></i>{" "}
                          Import
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardBody className="border border-dashed border-end-0 border-start-0">
                  <Form>
                    <Row className="g-3">
                      <Col xxl={12} sm={12}>
                        <div className="search-box">
                          <Input
                            type="text"
                            className="form-control search"
                            placeholder="Search for product name, code, stock status, supplier or any other product detail..."
                            onChange={(e) => handleSearch(e.target.value)}
                          />
                          <i className="ri-search-line search-icon"></i>
                        </div>
                      </Col>
                      <Col xxl={3} sm={4}>
                        <div>
                          <Select
                            value={filters.stockStatus}
                            onChange={(selected) => handleFilterChange('stockStatus', selected)}
                            options={stockStatusOptions}
                            name="stock-status"
                            placeholder="Stock Status"
                          />
                        </div>
                      </Col>
                      <Col xxl={3} sm={4}>
                        <div>
                          <Select
                            value={filters.supplier}
                            onChange={(selected) => handleFilterChange('supplier', selected)}
                            options={supplierOptions}
                            name="supplier"
                            placeholder="Supplier"
                          />
                        </div>
                      </Col>
                      <Col xxl={3} sm={4}>
                        <div>
                          <Button
                            type="button"
                            color="primary"
                            className="btn w-100"
                            onClick={() => applyFilter(filters)}
                          >
                            <i className="ri-equalizer-fill me-1 align-bottom"></i>
                            Apply Filters
                          </Button>
                        </div>
                      </Col>
                    </Row>
                    <br></br>
                    <ul className="nav nav-tabs nav-tabs-custom nav-success mb-3" role="tablist">
                      <li className="nav-item" role="presentation">
                        <a className="nav-link All py-3 active" data-bs-toggle="tab" id="All" href="#" role="tab" aria-selected="true">
                          All Products
                        </a>
                      </li>
                      <li className="nav-item" role="presentation">
                        <a className="nav-link py-3 New" data-bs-toggle="tab" id="New" href="#" role="tab" aria-selected="false" tabIndex="-1">
                          New
                        </a>
                      </li>
                    </ul>
                  </Form>
                </CardBody>
                <CardBody className="pt-0">
                  <div>
                    <TableContainer
                      columns={columns}
                      data={filteredProducts || []}
                      customPageSize={10}
                      divClass="table-responsive table-card mb-1"
                      tableClass="align-middle table-nowrap"
                      theadClass="table-light text-muted"
                    />
                  </div>
                  <Modal
                    isOpen={show}
                    toggle={handleClose}
                    centered={true}
                    className="modal-content"
                  >
                    {/* Modal content for adding/editing product */}
                  </Modal>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </Container>
      </div>
    </React.Fragment>
  );
};

export default Application;