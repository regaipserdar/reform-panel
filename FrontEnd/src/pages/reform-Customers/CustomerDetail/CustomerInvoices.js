import React, { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import {
  Card,
  CardBody,
  CardHeader,
  Badge,
  Table
} from 'reactstrap';

const CustomerInvoices = ({ pb, customerId }) => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchInvoices = async () => {
    try {
      const response = await pb.collection('invoices').getList(1, 50, {
        filter: `customer = "${customerId}"`,
        sort: '-created'
      });
      setInvoices(response.items);
    } catch (error) {
      console.error('Error fetching invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, [customerId]);

  const getStatusBadgeColor = (status) => {
    const statusColors = {
      'Ödendi': 'success',
      'Ödenmedi': 'danger',
      'Beklemede': 'warning',
      'İptal Edildi': 'secondary'
    };
    return statusColors[status] || 'primary';
  };

  if (loading) {
    return <div className="text-center p-3">Loading...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <h5 className="card-title mb-0">Faturalar</h5>
      </CardHeader>
      <CardBody>
        <div className="table-responsive">
          <Table className="table-hover table-nowrap mb-0">
            <thead>
              <tr>
                <th>Fatura No</th>
                <th>İsim</th>
                <th>Tutar</th>
                <th>Son Ödeme</th>
                <th>Durum</th>
                <th>Raporlar</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td>{invoice.invoice_number}</td>
                  <td>{invoice.name}</td>
                  <td>₺{invoice.total_amount?.toLocaleString()}</td>
                  <td>{new Date(invoice.due_date).toLocaleDateString()}</td>
                  <td>
                    <Badge color={getStatusBadgeColor(invoice.payment_status)}>
                      {invoice.payment_status}
                    </Badge>
                  </td>
                  <td>
                    {invoice.report && invoice.report.length > 0 ? (
                      <div className="d-flex gap-2">
                        {invoice.report.map((file, index) => (
                          <a
                            key={index}
                            href="#"
                            className="link-primary"
                            onClick={(e) => {
                              e.preventDefault();
                              // Download logic
                            }}
                          >
                            <i className="ri-file-text-line"></i> {index + 1}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          {invoices.length === 0 && (
            <div className="text-center text-muted py-4">
              <p className="mb-0">Fatura bulunamadı</p>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
};

CustomerInvoices.propTypes = {
  pb: PropTypes.object.isRequired,
  customerId: PropTypes.string.isRequired
};

export default CustomerInvoices;