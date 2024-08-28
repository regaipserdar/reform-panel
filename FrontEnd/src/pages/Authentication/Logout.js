import PropTypes from "prop-types";
import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { logoutUser } from "../../slices/auth/login/thunk";
import withRouter from "../../Components/Common/withRouter";

const Logout = ({ pb }) => {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { isUserLogout } = useSelector((state) => ({
    isUserLogout: state.Login.isUserLogout,
  }));

  useEffect(() => {
    const performLogout = async () => {
      try {
        if (pb) {
          await pb.authStore.clear();
        }
        dispatch(logoutUser());
      } catch (error) {
        console.error("Çıkış sırasında bir hata oluştu:", error);
        setError("Çıkış yapılırken bir hata oluştu. Lütfen tekrar deneyin.");
      } finally {
        setLoading(false);
      }
    };

    performLogout();
  }, [dispatch, pb]);

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (loading) {
    return <div>Çıkış yapılıyor...</div>;
  }

  if (isUserLogout) {
    return <Navigate to="/login" />;
  }

  return null;
};

Logout.propTypes = {
  pb: PropTypes.object,
};

export default withRouter(Logout);