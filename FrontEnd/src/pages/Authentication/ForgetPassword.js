import React, { useState, useContext } from 'react';
import { Row, Col, Alert, Card, CardBody, Container, Input, Label, Form } from "reactstrap";
import { Link } from "react-router-dom";
import { PocketBaseContext } from '../../PocketBaseContext';
import logoLight from "../../assets/images/logo-light.png";
import ParticlesAuth from "../AuthenticationInner/ParticlesAuth";

const ForgetPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const [resetError, setResetError] = useState(null);
  const pb = useContext(PocketBaseContext);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResetSuccess(false);
    setResetError(null);

    try {
      await pb.collection('users').requestPasswordReset(email);
      setResetSuccess(true);
    } catch (error) {
      setResetError(error.message || "Şifre sıfırlama isteği gönderilemedi. Lütfen tekrar deneyin.");
    }
  };

  document.title = "Reform Panel | Şifre Sıfırlama";

  return (
    <ParticlesAuth>
      <div className="auth-page-content mt-lg-5">
        <Container>
          <Row>
            <Col lg={12}>
              <div className="text-center mt-sm-5 mb-4 text-white-50">
                <div>
                  <Link to="/" className="d-inline-block auth-logo">
                    <img src={logoLight} alt="" height="20" />
                  </Link>
                </div>
                <p className="mt-3 fs-15 fw-medium">Reform Panel Dashboard</p>
              </div>
            </Col>
          </Row>

          <Row className="justify-content-center">
            <Col md={8} lg={6} xl={5}>
              <Card className="mt-4">
                <CardBody className="p-4">
                  <div className="text-center mt-2">
                    <h5 className="text-primary">Şifremi Unuttum</h5>
                    <p className="text-muted">Şifrenizi sıfırlamak için e-posta adresinizi girin</p>
                  </div>

                  {resetSuccess && (
                    <Alert color="success">
                      Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.
                    </Alert>
                  )}

                  {resetError && (
                    <Alert color="danger">
                      {resetError}
                    </Alert>
                  )}

                  <div className="p-2">
                    <Form onSubmit={handleSubmit}>
                      <div className="mb-4">
                        <Label className="form-label">E-posta</Label>
                        <Input
                          name="email"
                          className="form-control"
                          placeholder="E-posta adresinizi girin"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>

                      <div className="text-center mt-4">
                        <button className="btn btn-success w-100" type="submit">Şifre Sıfırlama Bağlantısı Gönder</button>
                      </div>
                    </Form>
                  </div>
                </CardBody>
              </Card>

              <div className="mt-4 text-center">
                <p className="mb-0">Şifrenizi hatırladınız mı? <Link to="/login" className="fw-semibold text-primary text-decoration-underline"> Giriş Yap </Link> </p>
              </div>
            </Col>
          </Row>
        </Container>
      </div>
    </ParticlesAuth>
  );
};

export default ForgetPasswordPage;