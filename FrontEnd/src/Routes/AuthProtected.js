import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { usePocketBase } from "../PocketBaseContext";
import { logoutUser } from "../slices/auth/login/thunk";

const AuthProtected = ({ children }) => {
  const dispatch = useDispatch();
  const pb = usePocketBase();
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    const isAuthenticated = pb.authStore.isValid;
    const user = pb.authStore.model;

    if (isAuthenticated && user) {
      setUserProfile(user);
    } else {
      dispatch(logoutUser());
    }
    setLoading(false);
  }, [dispatch, pb]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!userProfile) {
    return <Navigate to="/login" />;
  }

  return React.Children.map(children, child =>
    React.cloneElement(child, { userProfile: userProfile })
  );
};

export { AuthProtected };