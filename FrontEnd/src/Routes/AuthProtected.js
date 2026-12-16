import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePocketBase } from '../PocketBaseContext';

export function AuthProtected({ children }) {
  // The provider finishes restoring the session before rendering routes.
  const user = usePocketBase().authStore.model;
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/first-password" replace />;
  return children;
}
