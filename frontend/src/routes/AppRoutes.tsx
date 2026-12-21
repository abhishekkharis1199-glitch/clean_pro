import { Navigate, Route, Routes } from 'react-router-dom' Navigate, Route, Routes, useParams } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import LandingPage from '../pages/LandingPage'
import LoginPage from '../pages/LoginPage'
import RegisterPage from '../pages/RegisterPage'
import CustomerHomePage from '../pages/CustomerHomePage'
import CustomerDashboardPage from '../pages/CustomerDashboardPage'
import AdminDashboardPage from '../pages/AdminDashboardPage'
import ProviderSignupPage from '../pages/ProviderSignupPage'
import ServiceProvidersPage from '../pages/ServiceProvidersPage'
import ProviderPortalPage from '../pages/ProviderPortalPage'
import ForgotPasswordPage from '../pages/ForgotPasswordPage'
import ResetPasswordPage from '../pages/ResetPasswordPage'
import LocationPage from '../pages/LocationPage'
import CleaningCartPage from '../pages/CleaningCartPage'
import CleaningQuotePage from '../pages/CleaningQuotePage'

function LegacyServiceRedirect() {
  const { service, providerId } = useParams()
  return <Navigate to={`/customer/services/${service}${providerId ? `/${providerId}` : ''}`} replace />
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<LandingPage />} />
        <Route path="/location" element={<><LandingPage /><LocationPage /></>} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/provider/signup" element={<ProviderSignupPage />} />
        <Route path="/services/:service" element={<LegacyServiceRedirect />} />
        <Route path="/services/:service/:providerId" element={<LegacyServiceRedirect />} />
        <Route path="/customer/services/:service" element={<ServiceProvidersPage />} />
        <Route path="/customer/services/:service/:providerId" element={<ServiceProvidersPage />} />
        <Route path="/customer/cleaning/:providerId/quote" element={<CleaningQuotePage />} />
        <Route path="/cart" element={<CleaningCartPage />} />
        <Route path="/checkout" element={<CleaningCartPage checkout />} />
        <Route path="/customer" element={<Navigate to="/customer/dashboard" replace />} />
        <Route path="/customer/dashboard" element={<CustomerDashboardPage />} />
        <Route path="/customer/home" element={<CustomerHomePage />} />
        <Route path="/provider" element={<ProviderPortalPage />} />
        <Route path="/provider/requests" element={<ProviderPortalPage />} />
        <Route path="/provider/jobs" element={<ProviderPortalPage />} />
        <Route path="/provider/services" element={<ProviderPortalPage />} />
        <Route path="/provider/availability" element={<ProviderPortalPage />} />
        <Route path="/provider/earnings" element={<ProviderPortalPage />} />
        <Route path="/provider/reviews" element={<ProviderPortalPage />} />
        <Route path="/provider/profile" element={<ProviderPortalPage />} />
        <Route path="/provider/support" element={<ProviderPortalPage />} />
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>
    </Routes>
  )
}
