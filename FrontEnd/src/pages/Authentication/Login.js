import {homePath} from '../../domain/access.mjs';
import React, { useEffect, useState, useContext } from 'react';
import { Card, CardBody, Col, Container, Input, Label, Row, Button, Form, FormFeedback, Alert, Spinner } from 'reactstrap';
import { Link, useNavigate } from "react-router-dom";
import * as Yup from "yup";
import { useFormik } from "formik";
import { PocketBaseContext } from '../../PocketBaseContext';
import Turnstile from '../../Components/Common/Turnstile';

import logoLight from "../../assets/images/logo.png";

const Login = () => {
    document.title = "Giriş | Reform Panel";
    const pb = useContext(PocketBaseContext);
    const navigate = useNavigate();
    const [passwordShow, setPasswordShow] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");
    const [config, setConfig] = useState(null);
    const [token, setToken] = useState('');
    const [resetKey, setResetKey] = useState(0);
    const [configError, setConfigError] = useState('');
    useEffect(() => {
        let active = true;
        pb.send('/api/login-config').then((value) => { if (active) setConfig(value); })
          .catch((e) => { if (active) setConfigError(e.message); });
        return () => { active = false; };
    }, [pb]);

    useEffect(() => {
        if (pb?.authStore?.isValid) {
            navigate(pb.authStore.model.mustChangePassword ? '/first-password' : homePath(pb.authStore.model), { replace: true });
        }
    }, [pb, navigate]);

    useEffect(() => {
        if (errorMsg) {
            const timer = setTimeout(() => {
                setErrorMsg("");
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [errorMsg]);

    const validation = useFormik({
        enableReinitialize: true,
        initialValues: {
            identity: '',
            password: '',
        },
        validationSchema: Yup.object({
            identity: Yup.string().trim().required("Kullanıcı adınızı veya e-posta adresinizi girin."),
            password: Yup.string().required("Şifrenizi girin."),
        }),
        onSubmit: async (values) => {
            if (loading || !config?.ready || (config.required && !token)) return;
            setLoading(true);
            setErrorMsg("");
            try {
                await pb.collection('users').authWithPassword(values.identity, values.password, token);
                setLoading(false);
                navigate(pb.authStore.model.mustChangePassword ? '/first-password' : homePath(pb.authStore.model), { replace: true });
            } catch (error) {
                setToken(''); setResetKey((n) => n + 1);
                setLoading(false);
                if (error.data?.message) {
                    setErrorMsg(error.data.message);
                } else {
                    setErrorMsg("Giriş başarısız. Lütfen tekrar deneyin.");
                }
            }
        }
    });

    return (
        <React.Fragment>
            <main className="flex-grow-1 d-flex align-items-center py-4">
                <Container>
                    <Row className="justify-content-center">
                        <Col style={{ maxWidth: 470 }}>
                            <Card className="mb-0 rounded-4 shadow-sm">
                                <CardBody className="p-3 p-sm-4">
                                    <div className="text-center">
                                        <Link to="/" className="d-inline-flex align-items-center overflow-hidden bg-white rounded-3 mb-3" style={{ height: 80 }}>
                                            <img src={logoLight} alt="Reform" height="140" />
                                        </Link>
                                        <h1 className="fs-20 fw-semibold">Reform Yönetim Paneli</h1>
                                        <p className="text-muted mb-0">Devam etmek için hesabınıza giriş yapın.</p>
                                    </div>
                                    {errorMsg && (<Alert color="danger">{errorMsg}</Alert>)}
                                    <div className="p-2 mt-4">
                                        <Form noValidate onSubmit={validation.handleSubmit} action="#">
                                            <div className="mb-3">
                                                <Label htmlFor="identity" className="form-label">Kullanıcı adı veya e-posta</Label>
                                                <Input
                                                    id="identity" autoComplete="username" name="identity" autoCapitalize="none" spellCheck={false}
                                                    className="form-control py-2"
                                                    placeholder="Kullanıcı adınız veya e-posta adresiniz"
                                                    type="text"
                                                    onChange={validation.handleChange}
                                                    onBlur={validation.handleBlur}
                                                    value={validation.values.identity || ""}
                                                    invalid={validation.touched.identity && validation.errors.identity}
                                                />
                                                {validation.touched.identity && validation.errors.identity ? (
                                                    <FormFeedback type="invalid">{validation.errors.identity}</FormFeedback>
                                                ) : null}
                                            </div>

                                            <div className="mb-3">
                                                <Label className="form-label" htmlFor="password-input">Şifre</Label>
                                                <div className="position-relative auth-pass-inputgroup mb-3">
                                                    <Input
                                                        id="password-input" autoComplete="current-password" name="password"
                                                        value={validation.values.password || ""}
                                                        type={passwordShow ? "text" : "password"}
                                                        className="form-control py-2 pe-5"
                                                        placeholder="Şifrenizi girin"
                                                        onChange={validation.handleChange}
                                                        onBlur={validation.handleBlur}
                                                        invalid={validation.touched.password && validation.errors.password}
                                                    />
                                                    {validation.touched.password && validation.errors.password ? (
                                                        <FormFeedback type="invalid">{validation.errors.password}</FormFeedback>
                                                    ) : null}
                                                    <button
                                                        className="btn btn-link position-absolute end-0 top-0 py-2 text-decoration-none text-muted"
                                                        type="button"
                                                        aria-label={passwordShow ? "Şifreyi gizle" : "Şifreyi göster"} id="password-addon"
                                                        onClick={() => setPasswordShow(!passwordShow)}
                                                    >
                                                        <i className="ri-eye-fill align-middle"></i>
                                                    </button>
                                                </div>
                                            </div>


                                            {config?.required && config.ready && <Turnstile siteKey={config.siteKey} onToken={setToken} resetKey={resetKey} />}
                                            {(configError || (config && !config.ready)) && <Alert color="danger">{configError || 'Giriş doğrulaması yapılandırılmamış. Yöneticiye başvurun.'}</Alert>}
                                            {config?.required && <button type="button" className="btn btn-link btn-sm" onClick={() => setResetKey((n) => n + 1)}>Doğrulamayı yenile</button>}
                                            <div className="mt-4">
                                                <Button color="primary" disabled={loading || !config?.ready || (config.required && !token)} className="w-100 py-2" type="submit">
                                                    {loading ? <Spinner size="sm" className='me-2'> Yükleniyor... </Spinner> : null}
                                                    Giriş yap
                                                </Button>
                                            </div>
                                        </Form>
                                    </div>
                                </CardBody>
                            </Card>

                        </Col>
                    </Row>
                </Container>
            </main>
        </React.Fragment>
    );
};

export default Login;
