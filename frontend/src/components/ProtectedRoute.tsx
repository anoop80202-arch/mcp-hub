import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext';
import type { NavigationUser } from '../utils/navigationPermissions';
import AppLoading from './ui/AppLoading';

interface ProtectedRouteProps {
  redirectPath?: string;
  canAccess?: (user: NavigationUser) => boolean;
  unauthorizedRedirectPath?: string;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  redirectPath = '/login',
  canAccess,
  unauthorizedRedirectPath = '/',
}) => {
  const { auth, startupUnavailable } = useAuth();
  const { t } = useTranslation();

  if (auth.loading) {
    return <AppLoading fullScreen message={startupUnavailable ? t('auth.serverUnavailable') : undefined} />;
  }

  if (!auth.isAuthenticated) {
    return <Navigate to={redirectPath} replace />;
  }

  if (canAccess && !canAccess(auth.user)) {
    return <Navigate to={unauthorizedRedirectPath} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
