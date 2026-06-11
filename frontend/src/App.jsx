import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout & Assist components
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ProcurementAssistant from './components/ProcurementAssistant';

// Page Components
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import VendorManagement from './pages/VendorManagement';
import ContractManagement from './pages/ContractManagement';
import RFQList from './pages/RFQList';
import RFQCreate from './pages/RFQCreate';
import QuotationSubmit from './pages/QuotationSubmit';
import QuotationCompare from './pages/QuotationCompare';
import ApprovalWorkflow from './pages/ApprovalWorkflow';
import POInvoiceDetails from './pages/POInvoiceDetails';
import ReportsAnalytics from './pages/ReportsAnalytics';
import ActivityLogs from './pages/ActivityLogs';

// Route Guard
const PrivateRoute = ({ children }) => {
  const { token, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center text-slate-500">
        <span className="font-semibold text-sm">Validating Session...</span>
      </div>
    );
  }

  return token ? children : <Navigate to="/login" />;
};

// Workspace Layout Wrapper
const WorkspaceLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-brand-light dark:bg-brand-dark transition-colors duration-300">
      <Sidebar />
      <Navbar />
      <div className="relative">
        {children}
      </div>
      <ProcurementAssistant />
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Protected ERP Console Workspace */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <Dashboard />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/vendors"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <VendorManagement />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/contracts"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <ContractManagement />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/rfqs"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <RFQList />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/rfqs/create"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <RFQCreate />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/rfqs/:rfqId/submit"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <QuotationSubmit />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/rfqs/:rfqId/compare"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <QuotationCompare />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/approvals"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <ApprovalWorkflow />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/purchase-orders"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <POInvoiceDetails />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/invoices"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <POInvoiceDetails />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/reports"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <ReportsAnalytics />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />
        <Route
          path="/logs"
          element={
            <PrivateRoute>
              <WorkspaceLayout>
                <ActivityLogs />
              </WorkspaceLayout>
            </PrivateRoute>
          }
        />

        {/* Global Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
