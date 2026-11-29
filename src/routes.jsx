import { createBrowserRouter, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoadingSpinner from './components/common/LoadingSpinner';

// Layouts - Eagerly loaded as they're needed immediately
import MainLayout from './components/layouts/MainLayout';
import AuthLayout from './components/layouts/AuthLayout';

/**
 * Lazy-loaded Page Components
 * 
 * All pages are lazy-loaded using React.lazy() for optimal code splitting.
 * This reduces the initial bundle size and improves application load time.
 * Each page is loaded on-demand when the user navigates to that route.
 */

// Auth Pages
const Login = lazy(() => import('./pages/Auth/Login'));
const Register = lazy(() => import('./pages/Auth/Register'));
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/Auth/ResetPassword'));
const PharmacyRegistration = lazy(() => import('./pages/Auth/PharmacyRegistration'));
const PendingApproval = lazy(() => import('./pages/Auth/PendingApproval'));
const AuthCallback = lazy(() => import('./pages/Auth/AuthCallback'));

// Dashboard Pages
const Dashboard = lazy(() => import('./pages/Dashboard/Dashboard'));
const Products = lazy(() => import('./pages/Products/Products'));
const Orders = lazy(() => import('./pages/Orders/Orders'));
const Payments = lazy(() => import('./pages/Payments/Payments'));
const ProductAnalytics = lazy(() => import('./pages/Products/ProductAnalytics'));
const Reports = lazy(() => import('./pages/Reports/Reports'));
const Settings = lazy(() => import('./pages/Settings/Settings'));
const Users = lazy(() => import('./pages/Users/Users'));

// Featured Products & Subscriptions Pages
const SellerFeaturedProducts = lazy(() => import('./pages/Dashboard/SellerFeaturedProducts'));
const SellerSubscription = lazy(() => import('./pages/Dashboard/SellerSubscription'));
const NewSubscription = lazy(() => import('./pages/Dashboard/NewSubscription'));
const SellerProductSelection = lazy(() => import('./pages/Dashboard/SellerProductSelection'));
const FeatureProductPayment = lazy(() => import('./pages/Dashboard/FeatureProductPayment'));
const SubscriptionCallback = lazy(() => import('./pages/Dashboard/callbacks/SubscriptionCallback'));
const FeaturedProductCallback = lazy(() => import('./pages/Dashboard/callbacks/FeaturedProductCallback'));

// Promotions & Offers
const PromotionsList = lazy(() => import('./pages/Promotions/PromotionsList'));
const CreateOffer = lazy(() => import('./pages/Promotions/CreateOffer'));
const MyOffers = lazy(() => import('./pages/Promotions/MyOffers'));

// Notifications
const Notifications = lazy(() => import('./pages/Notifications/Notifications'));

// Error Pages
const NotFound = lazy(() => import('./pages/NotFound/NotFound'));

/**
 * Suspense Wrapper Component
 * 
 * Wraps lazy-loaded components with React Suspense to handle loading states.
 * Shows a full-screen loading spinner while the component is being loaded.
 * 
 * @param {Object} props - Component props
 * @param {React.ReactNode} props.children - The lazy-loaded component to wrap
 */
const SuspenseWrapper = ({ children }) => (
  <Suspense fallback={<LoadingSpinner fullScreen message="Loading..." />}>
    {children}
  </Suspense>
);

/**
 * Application Router Configuration
 * 
 * Uses React Router v6 with createBrowserRouter for optimal performance.
 * All page components are lazy-loaded for code splitting and better performance.
 * 
 * Route Structure:
 * - Protected routes (/) - Requires authentication, uses MainLayout
 *   - Dashboard, Products, Orders, Payments, Reports, Settings, Featured Products, Subscription
 * - Auth routes (/auth) - Public routes, uses AuthLayout
 *   - Login, Forgot Password, Reset Password
 * - Catch-all route (*) - Shows 404 Not Found page
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { 
        index: true, 
        element: <SuspenseWrapper><Dashboard /></SuspenseWrapper> 
      },
      { 
        path: 'products', 
        element: <SuspenseWrapper><Products /></SuspenseWrapper> 
      },
      { 
        path: 'products/:id/analytics', 
        element: <SuspenseWrapper><ProductAnalytics /></SuspenseWrapper> 
      },
      { 
        path: 'orders', 
        element: <SuspenseWrapper><Orders /></SuspenseWrapper> 
      },
      { 
        path: 'payments', 
        element: <SuspenseWrapper><Payments /></SuspenseWrapper> 
      },
      { 
        path: 'reports', 
        element: <SuspenseWrapper><Reports /></SuspenseWrapper> 
      },
      { 
        path: 'settings', 
        element: <SuspenseWrapper><Settings /></SuspenseWrapper> 
      },
      {
        path: 'featured-products',
        element: <SuspenseWrapper><SellerFeaturedProducts /></SuspenseWrapper>
      },
      {
        path: 'subscription',
        element: <SuspenseWrapper><SellerSubscription /></SuspenseWrapper>
      },
      {
        path: 'subscription/new',
        element: <SuspenseWrapper><NewSubscription /></SuspenseWrapper>
      },
      {
        path: 'products/feature',
        element: <SuspenseWrapper><SellerProductSelection /></SuspenseWrapper>
      },
      {
        path: 'products/feature/payment',
        element: <SuspenseWrapper><FeatureProductPayment /></SuspenseWrapper>
      },
      {
        path: 'subscription/payment-callback',
        element: <SuspenseWrapper><SubscriptionCallback /></SuspenseWrapper>
      },
      {
        path: 'products/feature/payment-callback',
        element: <SuspenseWrapper><FeaturedProductCallback /></SuspenseWrapper>
      },
      {
        path: 'users',
        element: <SuspenseWrapper><Users /></SuspenseWrapper>
      },
      {
        path: 'promotions',
        element: <SuspenseWrapper><PromotionsList /></SuspenseWrapper>
      },
      {
        path: 'promotions/create-offer/:promotionId',
        element: <SuspenseWrapper><CreateOffer /></SuspenseWrapper>
      },
      {
        path: 'promotions/my-offers',
        element: <SuspenseWrapper><MyOffers /></SuspenseWrapper>
      },
      {
        path: 'notifications',
        element: <SuspenseWrapper><Notifications /></SuspenseWrapper>
      }
    ]
  },
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      { 
        index: true, 
        element: <Navigate to="/auth/login" replace /> 
      },
      { 
        path: 'login', 
        element: <SuspenseWrapper><Login /></SuspenseWrapper> 
      },
      {
        path: 'register',
        element: <SuspenseWrapper><Register /></SuspenseWrapper>
      },
      {
        path: 'pharmacy-registration',
        element: <SuspenseWrapper><PharmacyRegistration /></SuspenseWrapper>
      },
      {
        path: 'pending-approval',
        element: <SuspenseWrapper><PendingApproval /></SuspenseWrapper>
      },
      {
        path: 'callback',
        element: <SuspenseWrapper><AuthCallback /></SuspenseWrapper>
      },
      { 
        path: 'forgot-password', 
        element: <SuspenseWrapper><ForgotPassword /></SuspenseWrapper> 
      },
      { 
        path: 'reset-password', 
        element: <SuspenseWrapper><ResetPassword /></SuspenseWrapper> 
      }
    ]
  },
  {
    path: '*',
    element: <SuspenseWrapper><NotFound /></SuspenseWrapper>
  }
]);
