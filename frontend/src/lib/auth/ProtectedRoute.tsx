import { Navigate, useLocation } from 'react-router-dom';
import { ReactNode } from 'react';

import { useAuthStore } from './auth.store';

interface Props {
  children: ReactNode;
  requireRoles?: string[];
}

export function ProtectedRoute({ children, requireRoles }: Props) {
  const location = useLocation();
  const { accessToken, hasAnyRole } = useAuthStore();

  if (!accessToken) {
    return <Navigate to="/marketplace" state={{ from: location, showLogin: true }} replace />;
  }
  if (requireRoles && requireRoles.length > 0 && !hasAnyRole(requireRoles)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}
