import React from 'react';
import { Card, CardBody, UncontrolledTooltip } from 'reactstrap';

const PocketBaseStatus = ({ status = { status: 'checking' } }) => {
    const currentStatus = status?.status || 'checking';
    const isOnline = currentStatus === 'online';


    return (
        <Card>
            <CardBody>
                <div className="d-flex align-items-center">
                    <div className="flex-shrink-0">
                        <div className={`avatar-sm rounded server-status ${currentStatus}`}>
                            <div className="avatar-title rounded bg-transparent text-reset">
                                <i className={`ri-database-2-line fs-24`}></i>
                            </div>
                        </div>
                    </div>
                    <div className="flex-grow-1 ms-3">
                        <div className="d-flex align-items-center">
                            <h4 className="fs-16 mb-0">Cloudflare Workers</h4>
                            <span className={`badge server-status ${currentStatus} fs-12 ms-2`}>
                                {isOnline ? 'Çevrimiçi' : currentStatus === 'checking' ? 'Kontrol ediliyor' : 'Çevrimdışı'}
                            </span>
                        </div>

                        {/* Server URL */}
                        {status.baseUrl && (
                            <div className="mt-2">
                                <p className="text-muted mb-0 fs-12">
                                    <i className="ri-link me-1"></i>
                                    <a
                                        href={`${status.baseUrl}/api/health`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-reset text-decoration-underline"
                                        id="workerHealth"
                                    >
                                        {status.baseUrl}
                                    </a>
                                </p>
                                <UncontrolledTooltip placement="top" target="workerHealth">
                                    API durumu
                                </UncontrolledTooltip>
                            </div>
                        )}

                        {isOnline ? (
                            <>
                                <div className="mt-3">
                                    <p className="text-muted mb-0 fs-12">
                                        <i className="ri-time-line me-1"></i>
                                        Son kontrol: {new Date(status.lastChecked || Date.now()).toLocaleString('tr-TR')}
                                    </p>
                                </div>
                                {status.healthCheck && (
                                    <div className="mt-2">
                                        <p className="text-muted mb-0 fs-12">
                                            <i className="ri-heart-pulse-line me-1 text-success"></i>
                                            Sunucu çalışıyor
                                        </p>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="mt-2">
                                <p className="text-danger mb-0 fs-12">
                                    <i className="ri-error-warning-line me-1"></i>
                                    {status.message || 'Bağlantı hatası'}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </CardBody>
        </Card>
    );
};

export default PocketBaseStatus;