import React, { useEffect, useContext } from 'react';
import { Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { PocketBaseContext } from '../../PocketBaseContext';
import { logoutUser } from "../../slices/auth/login/thunk";

const Logout = () => {
  const dispatch = useDispatch();
  const pb = useContext(PocketBaseContext);

  useEffect(() => {
    const performLogout = async () => {
      try {
        if (pb.authStore.isValid) {
          await pb.authStore.clear();
        }
        dispatch(logoutUser());
      } catch (error) {
        console.error("Çıkış sırasında bir hata oluştu:", error);
      }
    };

    performLogout();
  }, [dispatch, pb]);

  return <Navigate to="/login" />;
};

export default Logout;