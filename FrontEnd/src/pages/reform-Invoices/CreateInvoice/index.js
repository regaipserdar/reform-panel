import React, { useState } from 'react';
import {
 Card,
 CardBody,
 CardHeader,
 Col,
 Container,
 Form,
 Input,
 Label,
 Nav,
 NavItem,
 Row,
 TabContent,
 TabPane
} from 'reactstrap';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import CustomerDetails from './CustomerDetails';
import InvoiceSummary from './InvoiceSummary';

const InvoiceCreation = ({ pb }) => {
 const [activeTab, setActiveTab] = useState(1);
 const [completedSteps, setCompletedSteps] = useState([]);

 const toggleTab = (tab) => {
   if (activeTab !== tab && tab >= 1 && tab <= 4) {
     setActiveTab(tab);
     if (!completedSteps.includes(tab - 1)) {
       setCompletedSteps([...completedSteps, tab - 1]);
     }
   }
 };

 const validationSchema = Yup.object({
   customer: Yup.string().required('Customer selection is required'),
   customer_address: Yup.string().required('Invoice address is required'), 
   invoice_number: Yup.string().required('Invoice number is required'),
   total_amount: Yup.number().required('Total amount is required'),
   payment_status: Yup.string().required('Payment status is required'),
   due_date: Yup.date().required('Due date is required')
 });

 const formik = useFormik({
   initialValues: {
     name: '',
     invoice_number: '',
     customer: '',
     total_amount: '',
     payment_status: 'Beklemede',
     due_date: '',
     report: [],
     selectedCustomerData: null,
   },
   validationSchema,
   onSubmit: async (values) => {
     try {
       await pb.collection('invoices').create(values);
     } catch (error) {
       console.error('Error creating invoice:', error);
     }
   }
 });

 return (
   <div className="page-content">
     <Container fluid>
       <Row>
         <Col lg={12}>
           <Card>
             <CardHeader>
               <h4 className="card-title mb-0">Create New Invoice</h4>
             </CardHeader>
             <CardBody>
               <Form className="form-steps" onSubmit={formik.handleSubmit}>
                 <Row className="gy-5">
                   <Col lg={3}>
                     <Nav className="flex-column custom-nav nav-pills">
                       {[
                         { step: 1, title: 'Customer Details' },
                         { step: 2, title: 'Invoice Details' },
                         { step: 3, title: 'Payment Details' },
                         { step: 4, title: 'Confirmation' }
                       ].map((item) => (
                         <NavItem key={item.step}>
                           <button
                             className={`nav-link ${activeTab === item.step ? 'active' : ''}`}
                             onClick={() => toggleTab(item.step)}
                             type="button"
                             role="tab"
                           >
                             <span className="step-title me-2">
                               <i className={`${
                                 completedSteps.includes(item.step) 
                                   ? 'ri-checkbox-circle-fill text-success' 
                                   : 'ri-close-circle-fill'
                               } step-icon me-2`}></i>
                               Step {item.step}
                             </span>
                             {item.title}
                           </button>
                         </NavItem>
                       ))}
                     </Nav>
                   </Col>

                   <Col lg={6}>
                     <div className="px-lg-4">
                       <TabContent activeTab={activeTab}>
                         <TabPane tabId={1}>
                           <div>
                             <h5>Customer Selection</h5>
                             <p className="text-muted">Select or enter customer details</p>
                           </div>
                           <CustomerDetails formik={formik} onNext={() => toggleTab(2)} />
                         </TabPane>

                         <TabPane tabId={2}>
                           <div>
                             <h5>Invoice Information</h5>
                             <p className="text-muted">Fill invoice details</p>
                           </div>
                           {/* Invoice details fields */}
                         </TabPane>

                         <TabPane tabId={3}>
                           <div>
                             <h5>Payment Information</h5>
                             <p className="text-muted">Enter payment details</p>
                           </div>
                           {/* Payment details fields */}
                         </TabPane>

                         <TabPane tabId={4}>
                           <div>
                             <h5>Review & Confirm</h5>
                             <p className="text-muted">Verify invoice details</p>
                           </div>
                           {/* Confirmation summary */}
                         </TabPane>
                       </TabContent>
                     </div>
                   </Col>

                   <Col lg={3}>
                     <div className="d-flex justify-content-between align-items-center mb-3">
                       <h5 className="fs-14 text-primary mb-0">Invoice Summary</h5>
                     </div>
                     <InvoiceSummary selectedCustomer={formik.values.selectedCustomerData} />
                   </Col>
                 </Row>
               </Form>
             </CardBody>
           </Card>
         </Col>
       </Row>
     </Container>
   </div>
 );
};

export default InvoiceCreation;