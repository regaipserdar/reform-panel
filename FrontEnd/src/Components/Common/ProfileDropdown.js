import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Dropdown, DropdownItem, DropdownMenu, DropdownToggle } from 'reactstrap';
import PropTypes from 'prop-types';

//import images
import avatar1 from "../../assets/images/users/avatar-1.jpg";

const ProfileDropdown = ({ pb }) => {
    const [userData, setUserData] = useState(null);
    const [isProfileDropdown, setIsProfileDropdown] = useState(false);

    useEffect(() => {
        const fetchUserData = async () => {
            if (pb && pb.authStore.isValid) {
                try {
                    // PocketBase nesnesinin ve doğrulama durumunun kontrolü
                    console.log("PocketBase nesnesi mevcut:", pb);
                    console.log("Kullanıcı doğrulaması geçerli:", pb.authStore.isValid);
    
                    // Kullanıcı ID'sini kontrol et
                    const userId = pb.authStore.model.id;
                    console.log("Kullanıcı ID'si:", userId);
    
                    // API çağrısı öncesinde bilgi
                    console.log("API çağrısı yapılıyor...");
    
                    // API'den kullanıcı verilerini al
                    const record = await pb.collection('users').getOne(userId, {
                        expand: 'role', // İlişkili alanları genişlet
                    });
    
                    // API yanıtını logla
                    console.log("API yanıtı başarılı:", record);
    
                    // Kullanıcı verilerini state'e kaydet
                    setUserData(record);
                    console.log("Kullanıcı verileri state'e kaydedildi:", record);
                } catch (error) {
                    // Hata durumunu logla
                    console.error("Kullanıcı bilgileri alınamadı:", error);
                }
            } else {
                console.warn("PocketBase nesnesi veya geçerli bir kullanıcı doğrulaması bulunamadı.");
            }
        };
    
        fetchUserData();
    }, [pb]);
    
    

    const toggleProfileDropdown = () => {
        setIsProfileDropdown(!isProfileDropdown);
    };

    return (
        <React.Fragment>
            <Dropdown isOpen={isProfileDropdown} toggle={toggleProfileDropdown} className="ms-sm-3 header-item topbar-user">
                <DropdownToggle tag="button" type="button" className="btn">
                    <span className="d-flex align-items-center">
                        <img className="rounded-circle header-profile-user" 
                             src={userData?.avatar ? `${pb.baseUrl}/api/files/${userData.collectionId}/${userData.id}/${userData.avatar}` : avatar1}
                             alt="Header Avatar" />
                        <span className="text-start ms-xl-2">
                            <span className="d-none d-xl-inline-block ms-1 fw-medium user-name-text">{userData?.name}</span>
                            <span className="d-none d-xl-block ms-1 fs-12 text-muted user-name-sub-text">{userData?.role || "Üye"}</span>
                        </span>
                    </span>
                </DropdownToggle>
                <DropdownMenu className="dropdown-menu-end">
                    <h6 className="dropdown-header">Hoş geldiniz {userData?.name}!</h6>
                    <DropdownItem className='p-0'>
                        <Link to="/profile" className="dropdown-item">
                            <i className="mdi mdi-account-circle text-muted fs-16 align-middle me-1"></i>
                            <span className="align-middle">Profil</span>
                        </Link>
                    </DropdownItem>
                    <DropdownItem className='p-0'>
                        <Link to="/apps-chat" className="dropdown-item">
                            <i className="mdi mdi-message-text-outline text-muted fs-16 align-middle me-1"></i>
                            <span className="align-middle">Mesajlar</span>
                        </Link>
                    </DropdownItem>
                    <DropdownItem className='p-0'>
                        <Link to="#" className="dropdown-item">
                            <i className="mdi mdi-calendar-check-outline text-muted fs-16 align-middle me-1"></i>
                            <span className="align-middle">Görev Tahtası</span>
                        </Link>
                    </DropdownItem>
                    <DropdownItem className='p-0'>
                        <Link to="/pages-faqs" className="dropdown-item">
                            <i className="mdi mdi-lifebuoy text-muted fs-16 align-middle me-1"></i>
                            <span className="align-middle">Yardım</span>
                        </Link>
                    </DropdownItem>
                    <div className="dropdown-divider"></div>
                    <DropdownItem className='p-0'>
                        <Link to="/pages-profile-settings" className="dropdown-item">
                            <span className="badge bg-success-subtle text-success mt-1 float-end">Yeni</span>
                            <i className="mdi mdi-cog-outline text-muted fs-16 align-middle me-1"></i>
                            <span className="align-middle">Ayarlar</span>
                        </Link>
                    </DropdownItem>
                    <DropdownItem className='p-0'>
                        <Link to="/auth-lockscreen-basic" className="dropdown-item">
                            <i className="mdi mdi-lock text-muted fs-16 align-middle me-1"></i>
                            <span className="align-middle">Ekranı Kilitle</span>
                        </Link>
                    </DropdownItem>
                    <DropdownItem className='p-0'>
                        <Link to="/logout" className="dropdown-item">
                            <i className="mdi mdi-logout text-muted fs-16 align-middle me-1"></i>
                            <span className="align-middle" data-key="t-logout">Çıkış Yap</span>
                        </Link>
                    </DropdownItem>
                </DropdownMenu>
            </Dropdown>
        </React.Fragment>
    );
};

ProfileDropdown.propTypes = {
    pb: PropTypes.object.isRequired,
};

export default ProfileDropdown;