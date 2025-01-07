// CustomerDetails.js
import React, { useState, useEffect, useContext } from 'react';
import {
  Row,
  Col,
  Input,
  Label,
  Button,
  FormFeedback,
  Table,
  Card,
  CardBody
} from 'reactstrap';
import { PocketBaseContext } from '../../../PocketBaseContext';

const CustomerDetails = ({ formik, onNext }) => {
  const pb = useContext(PocketBaseContext);
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isManualEntry, setIsManualEntry] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredCustomers, setFilteredCustomers] = useState([]);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const records = await pb.collection('customers').getList(1, 50, {
          sort: 'name',
        });
        setCustomers(records.items);
        setFilteredCustomers(records.items);
      } catch (error) {
        console.error('Error fetching customers:', error);
      }
    };
    fetchCustomers();
  }, [pb]);

  useEffect(() => {
    const filtered = customers.filter(customer =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.customer_brand_description.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCustomers(filtered);
  }, [searchTerm, customers]);

  const handleCustomerSelect = (customer) => {
    setSelectedCustomer(customer);
    formik.setFieldValue('customer', customer.id);
    formik.setFieldValue('customer_name', customer.name);
    formik.setFieldValue('selectedCustomerData', customer);
  };
  
  const handleManualEntry = () => {
    setIsManualEntry(!isManualEntry);
    if (!isManualEntry) {
      setSelectedCustomer(null);
      formik.setFieldValue('customer', '');
      formik.setFieldValue('selectedCustomerData', null);
      formik.setFieldValue('customer_name', '');
      formik.setFieldValue('customer_address', '');
      formik.setFieldValue('customer_brand_description', '');
    }
  };

  const handleNext = () => {
    if (formik.values.customer || isManualEntry) {
      onNext();
    }
  };

  return (
    <div>
      <Row className="mb-3">
        <Col md={8}>
          <div className="mb-3">
            <Label>Search Customer</Label>
            <Input
              type="text"
              placeholder="Search by name or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </Col>
        <Col md={4}>
          <div className="d-flex align-items-end h-100">
            <Button
              color="primary"
              outline
              onClick={() => setIsManualEntry(!isManualEntry)}
            >
              {isManualEntry ? 'Select Existing' : 'Manual Entry'}
            </Button>
          </div>
        </Col>
      </Row>
  
      {isManualEntry ? (
        <Card>
          <CardBody>
            <Row>
              <Col md={6}>
                <div className="mb-3">
                  <Label>Customer Name</Label>
                  <Input
                    type="text"
                    name="customer_name"
                    onChange={formik.handleChange}
                    value={formik.values.customer_name || ''}
                    invalid={formik.touched.customer_name && formik.errors.customer_name}
                  />
                  <FormFeedback>{formik.errors.customer_name}</FormFeedback>
                </div>
              </Col>
              <Col md={6}>
                <div className="mb-3">
                  <Label>Description</Label>
                  <Input
                    type="text"
                    name="customer_brand_description"
                    onChange={formik.handleChange}
                    value={formik.values.customer_brand_description || ''}
                  />
                </div>
              </Col>
            </Row>
            <Row>
              <Col md={12}>
                <div className="mb-3">
                  <Label>Invoice Address</Label>
                  <Input
                    type="textarea"
                    name="customer_address"
                    rows="3"
                    onChange={formik.handleChange}
                    value={formik.values.customer_address || ''}
                    invalid={formik.touched.customer_address && formik.errors.customer_address}
                  />
                  <FormFeedback>{formik.errors.customer_address}</FormFeedback>
                </div>
              </Col>
            </Row>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody>
            <Table hover responsive>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Type</th>
                  <th>Address</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr 
                    key={customer.id}
                    onClick={() => handleCustomerSelect(customer)}
                    className={selectedCustomer?.id === customer.id ? 'table-success' : ''}
                    style={{cursor: 'pointer'}}
                  >
                    <td>{customer.name}</td>
                    <td>{customer.customer_brand_description}</td>
                    <td>{customer.kurumsallik}</td>
                    <td>{customer.customer_address}</td>
                    <td className="text-center">
                      {selectedCustomer?.id === customer.id ? (
                        <i className="ri-checkbox-circle-fill text-success fs-17"></i>
                      ) : (
                        <i className="ri-add-circle-line fs-17"></i>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      )}
  
      <div className="d-flex justify-content-end mt-3">
        <Button
          color="success"
          onClick={handleNext}
          disabled={(!selectedCustomer && !isManualEntry) || (isManualEntry && (!formik.values.customer_name || !formik.values.customer_address))}
        >
          Next Step
        </Button>
      </div>
    </div>
  );
};

export default CustomerDetails;