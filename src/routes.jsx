import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import ProtectedRoute from './components/common/ProtectedRoute';
import RoleRoute from './components/common/RoleRoute';
import LoadingSpinner from './components/common/LoadingSpinner';
import MainLayout from './components/layouts/MainLayout';
import AuthLayout from './components/layouts/AuthLayout';

const Login = lazy(() => import('./pages/sbms/auth/Login'));
const Register = lazy(() => import('./pages/sbms/auth/Register'));
const VerifyOtp = lazy(() => import('./pages/sbms/auth/VerifyOtp'));
const ForgotPassword = lazy(() => import('./pages/sbms/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/sbms/auth/ResetPassword'));

const RootRedirect = lazy(() => import('./pages/sbms/RootRedirect'));
const Explore = lazy(() => import('./pages/sbms/Explore'));
const SearchResults = lazy(() => import('./pages/sbms/SearchResults'));
const ProviderProfile = lazy(() => import('./pages/sbms/ProviderProfile'));
const CreateBooking = lazy(() => import('./pages/sbms/CreateBooking'));
const Bookings = lazy(() => import('./pages/sbms/Bookings'));
const BookingDetail = lazy(() => import('./pages/sbms/BookingDetail'));
const ConsentRequests = lazy(() => import('./pages/sbms/ConsentRequests'));
const Notifications = lazy(() => import('./pages/sbms/Notifications'));
const Messages = lazy(() => import('./pages/sbms/Messages'));
const Support = lazy(() => import('./pages/sbms/Support'));
const SupportIssue = lazy(() => import('./pages/sbms/SupportIssue'));
const Settings = lazy(() => import('./pages/sbms/Settings'));
const Forbidden = lazy(() => import('./pages/sbms/Forbidden'));
const NotFound = lazy(() => import('./pages/sbms/NotFound'));

const ProviderDashboard = lazy(() => import('./pages/sbms/provider/ProviderDashboard'));
const ProviderServices = lazy(() => import('./pages/sbms/provider/ProviderServices'));
const ProviderPosts = lazy(() => import('./pages/sbms/provider/ProviderPosts'));
const ProviderVerification = lazy(() => import('./pages/sbms/provider/ProviderVerification'));

const AdminDashboard = lazy(() => import('./pages/sbms/admin/AdminDashboard'));
const AdminVerifications = lazy(() => import('./pages/sbms/admin/AdminVerifications'));
const AdminUsers = lazy(() => import('./pages/sbms/admin/AdminUsers'));
const AdminCategories = lazy(() => import('./pages/sbms/admin/AdminCategories'));
const AdminReports = lazy(() => import('./pages/sbms/admin/AdminReports'));

const wrap = (element) => (
  <Suspense fallback={<LoadingSpinner fullScreen message="Loading…" />}>{element}</Suspense>
);

const provider = (element) => (
  <RoleRoute roles={['provider', 'administrator']}>{wrap(element)}</RoleRoute>
);

const admin = (element, permission) => (
  <RoleRoute roles={['administrator']} permission={permission}>
    {wrap(element)}
  </RoleRoute>
);

const support = (element) => (
  <RoleRoute roles={['support_agent', 'administrator']}>{wrap(element)}</RoleRoute>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: wrap(<RootRedirect />) },
      { path: 'explore', element: wrap(<Explore />) },
      { path: 'search', element: wrap(<SearchResults />) },
      { path: 'providers/:id', element: wrap(<ProviderProfile />) },
      { path: 'book/:serviceId', element: wrap(<CreateBooking />) },
      { path: 'bookings', element: wrap(<Bookings />) },
      { path: 'bookings/:id', element: wrap(<BookingDetail />) },
      { path: 'consents', element: wrap(<ConsentRequests />) },
      { path: 'notifications', element: wrap(<Notifications />) },
      { path: 'messages', element: wrap(<Messages />) },
      { path: 'support', element: support(<Support />) },
      { path: 'support/:id', element: support(<SupportIssue />) },
      { path: 'settings', element: wrap(<Settings />) },

      { path: 'provider', element: provider(<ProviderDashboard />) },
      { path: 'provider/bookings', element: provider(<Bookings />) },
      { path: 'provider/services', element: provider(<ProviderServices />) },
      { path: 'provider/posts', element: provider(<ProviderPosts />) },
      { path: 'provider/verification', element: provider(<ProviderVerification />) },

      { path: 'admin', element: admin(<AdminDashboard />) },
      {
        path: 'admin/verifications',
        element: admin(<AdminVerifications />, 'verify_providers'),
      },
      { path: 'admin/users', element: admin(<AdminUsers />, 'configure_platform') },
      { path: 'admin/categories', element: admin(<AdminCategories />, 'configure_platform') },
      {
        path: 'admin/reports',
        element: admin(<AdminReports />, 'view_platform_reports'),
      },

      { path: 'forbidden', element: wrap(<Forbidden />) },
      { path: '*', element: wrap(<NotFound />) },
    ],
  },
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      { index: true, element: <Navigate to="/auth/login" replace /> },
      { path: 'login', element: wrap(<Login />) },
      { path: 'register', element: wrap(<Register />) },
      { path: 'verify', element: wrap(<VerifyOtp />) },
      { path: 'forgot-password', element: wrap(<ForgotPassword />) },
      { path: 'reset-password', element: wrap(<ResetPassword />) },
    ],
  },
]);

export default router;
