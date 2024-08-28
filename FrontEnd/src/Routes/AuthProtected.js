import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import { logoutUser } from "../slices/auth/login/thunk";

// AuthProtected bileşeni, çocuk bileşenlerini kullanıcı kimlik doğrulama durumuna göre korur
const AuthProtected = ({ children, pb }) => {
  // Redux'un dispatch işlevini almak için useDispatch hook'unu kullan
  const dispatch = useDispatch();

  // Yükleme durumunu ve kullanıcı profilini yönetmek için state'ler
  const [loading, setLoading] = useState(true); // Sayfa yükleniyor mu?
  const [userProfile, setUserProfile] = useState(null); // Kullanıcı profili bilgisi

  useEffect(() => {
    // Kullanıcının kimlik doğrulama durumunu ve profil bilgisini kontrol eden etki
    const isAuthenticated = pb.authStore.isValid; // Kimlik doğrulamanın geçerli olup olmadığını kontrol et
    const user = pb.authStore.model; // Kullanıcı profil bilgilerini al

    if (isAuthenticated && user) {
      // Kullanıcı kimlik doğrulaması geçerliyse ve kullanıcı bilgisi varsa
      setUserProfile(user); // Kullanıcı profil bilgilerini state'e ata
    } else {
      // Kimlik doğrulama geçerli değilse veya kullanıcı bilgisi yoksa
      dispatch(logoutUser()); // Kullanıcıyı çıkış yaptır
    }
    setLoading(false); // Yükleme işlemi tamamlandı
  }, [dispatch, pb]); // `dispatch` ve `pb` değiştiğinde etkilenir

  // Kullanıcı profili yüklenmemişse ve hala yüklenme durumu devam etmiyorsa
  if (loading) {
    return <div>Loading...</div>;
  }

  if (!userProfile) {
    return <Navigate to="/login" />;
  }

  return React.Children.map(children, child =>
    React.cloneElement(child, { pb: pb, userProfile: userProfile })
  );
};

export { AuthProtected };
