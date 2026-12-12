import { Box, CircularProgress } from '@mui/material';
import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/useAuth';

interface ProtectedRouteProps {
    children: ReactNode;
    requireAdmin?: boolean;
}

function ProtectedRoute({ children, requireAdmin }: ProtectedRouteProps) {
    const { isAuthenticated, isAdmin, initializing } = useAuth();
    const location = useLocation();

    if (initializing) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!isAuthenticated) {
        const target = encodeURIComponent(location.pathname + location.search);
        return <Navigate to={`/login?redirect=${target}`} replace />;
    }

    if (requireAdmin && !isAdmin) {
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
}

export default ProtectedRoute;
