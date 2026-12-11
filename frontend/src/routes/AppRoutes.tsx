import { Navigate, Route, Routes } from 'react-router-dom'
import MainLayout from '../layouts/MainLayout'
import LandingPage from '../pages/LandingPage'
import LoginPage from '../pages/LoginPage'
import RegisterPage from '../pages/RegisterPage'
import CustomerDashboardPage from '../pages/CustomerDashboardPage'
import AdminDashboardPage from '../pages/AdminDashboardPage'
import ProviderSignupPage from '../pages/ProviderSignupPage'
import ServiceProvidersPage from '../pages/ServiceProvidersPage'
import ProviderPortalPage from '../pages/ProviderPortalPage'
import ForgotPasswordPage from '../pages/ForgotPasswordPage'
import ResetPasswordPage from '../pages/ResetPasswordPage'
import CustomerHomePage from '../pages/CustomerHomePage'

export default function AppRoutes() {
  const savedLocation = localStorage.getItem('cleanpro_location')
  const rootDestination = savedLocation ? '/home' : '/location'

  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Navigate to={rootDestination} replace />} />
        <Route path="/location" element={<LandingPage />} />
        <Route path="/home" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/provider/signup" element={<ProviderSignupPage />} />
        <Route path="/services/:service" element={<ServiceProvidersPage />} />
        <Route path="/services/:service/:providerId" element={<ServiceProvidersPage />} />
        <Route path="/customer" element={<CustomerDashboardPage />} />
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
