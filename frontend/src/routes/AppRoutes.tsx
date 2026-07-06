import { Routes, Route } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import Dashboard from '../pages/Dashboard';
import LegalEntitiesPage from '../pages/LegalEntitiesPage';
import LegalEntityFormPage from '../pages/LegalEntityFormPage';
import BusinessUnitsPage from '../pages/BusinessUnitsPage';
import BusinessUnitFormPage from '../pages/BusinessUnitFormPage';
import ServicesPage from '../pages/ServicesPage';
import ServiceFormPage from '../pages/ServiceFormPage';
import ServiceReportPage from '../pages/ServiceReportPage';
import BusinessUnitsReportPage from '../pages/BusinessUnitsReportPage';
import NotFoundPage from '../pages/NotFoundPage';
import ProtectedRoute from '../components/ProtectedRoute';
import RoleGuard from '../components/RoleGuard';
import Navbar from '../components/Navbar';

export default function AppRoutes() {
  return (
    <>
      <ProtectedRoute>
        <Navbar />
      </ProtectedRoute>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/legal-entities" element={<ProtectedRoute><LegalEntitiesPage /></ProtectedRoute>} />
        <Route path="/legal-entities/new" element={<ProtectedRoute><RoleGuard roles={['ROLE_ADMIN', 'ROLE_EDITOR']}><LegalEntityFormPage /></RoleGuard></ProtectedRoute>} />
        <Route path="/legal-entities/:id/edit" element={<ProtectedRoute><RoleGuard roles={['ROLE_ADMIN', 'ROLE_EDITOR']}><LegalEntityFormPage /></RoleGuard></ProtectedRoute>} />
        <Route path="/business-units" element={<ProtectedRoute><BusinessUnitsPage /></ProtectedRoute>} />
        <Route path="/business-units/new" element={<ProtectedRoute><RoleGuard roles={['ROLE_ADMIN', 'ROLE_EDITOR']}><BusinessUnitFormPage /></RoleGuard></ProtectedRoute>} />
        <Route path="/business-units/:id/edit" element={<ProtectedRoute><RoleGuard roles={['ROLE_ADMIN', 'ROLE_EDITOR']}><BusinessUnitFormPage /></RoleGuard></ProtectedRoute>} />
        <Route path="/services" element={<ProtectedRoute><ServicesPage /></ProtectedRoute>} />
        <Route path="/services/new" element={<ProtectedRoute><RoleGuard roles={['ROLE_ADMIN', 'ROLE_EDITOR']}><ServiceFormPage /></RoleGuard></ProtectedRoute>} />
        <Route path="/services/:id/edit" element={<ProtectedRoute><RoleGuard roles={['ROLE_ADMIN', 'ROLE_EDITOR']}><ServiceFormPage /></RoleGuard></ProtectedRoute>} />
        <Route path="/reports/services" element={<ProtectedRoute><ServiceReportPage /></ProtectedRoute>} />
        <Route path="/reports/business-units" element={<ProtectedRoute><BusinessUnitsReportPage /></ProtectedRoute>} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}