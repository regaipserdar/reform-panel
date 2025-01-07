import React from 'react';
import { Card, CardHeader, CardBody, Table } from 'reactstrap';

const InvoiceSummary = ({ selectedCustomer }) => {
  if (!selectedCustomer) {
    return (
      <Card>
        <CardBody>
          <div className="text-center text-muted p-4">
            Lütfen müşteri seçiniz
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <h5 className="mb-0">Seçilen Müşteri</h5>
      </CardHeader>
      <CardBody>
        <Table responsive className="mb-0">
          <tbody>
            <tr>
              <th scope="row" width="200">Müşteri Adı:</th>
              <td>{selectedCustomer.name}</td>
            </tr>
            <tr>
              <th scope="row">Müşteri Tipi:</th>
              <td>{selectedCustomer.kurumsallik}</td>
            </tr>
            {selectedCustomer.customer_brand_description && (
              <tr>
                <th scope="row">Açıklama:</th>
                <td>{selectedCustomer.customer_brand_description}</td>
              </tr>
            )}
          </tbody>
        </Table>
      </CardBody>
    </Card>
  );
};

export default InvoiceSummary;