import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import LoginPage from "./pages/Login";
import RegisterPage from "./pages/Register";
import DashboardPage from "./pages/Dashboard";
import ProjectsPage from "./pages/Projects";
import CertificatesPage from "./pages/Certificates";
import QueuePage from "./pages/Queue";
import SearchPage from "./pages/Search";
import NotificationsPage from "./pages/Notifications";
import AuditPage from "./pages/Audit";

import ProfilePage from "./pages/Profile";
import UsersPage from "./pages/Users";
import AnalyticsPage from "./pages/Analytics";
import ReportsPage from "./pages/Reports";
import { Spinner } from "./components/UI";

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}><Spinner /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;
  return <Layout>{children}</Layout>;
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}><Spinner /></div>;
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/projects" element={<ProtectedRoute roles={["student"]}><ProjectsPage /></ProtectedRoute>} />
          <Route path="/certificates" element={<ProtectedRoute><CertificatesPage /></ProtectedRoute>} />
          <Route path="/queue" element={<ProtectedRoute roles={["faculty_verifier", "portfolio_admin"]}><QueuePage /></ProtectedRoute>} />
          <Route path="/search" element={<ProtectedRoute roles={["faculty_verifier", "recruiter", "portfolio_admin"]}><SearchPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/audit" element={<ProtectedRoute roles={["faculty_verifier", "portfolio_admin"]}><AuditPage /></ProtectedRoute>} />
          
          <Route path="/profile" element={<ProtectedRoute roles={["student"]}><ProfilePage /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute roles={["portfolio_admin"]}><UsersPage /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute roles={["portfolio_admin"]}><AnalyticsPage /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute roles={["recruiter", "portfolio_admin"]}><ReportsPage /></ProtectedRoute>} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
