import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import Layout, { Protected } from "./components/Layout";
import { isDesktopApp } from "./platform";
import Login from "./pages/Login";
import DownloadPage from "./pages/DownloadPage";
import UserManualPage from "./pages/UserManualPage";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import AcceptInvitation from "./pages/AcceptInvitation";
import Account from "./pages/Account";
import LegalPage from "./pages/LegalPage";
import ChurchSetup from "./pages/ChurchSetup";
import Dashboard from "./pages/Dashboard";
import Members from "./pages/Members";
import MemberDetail from "./pages/MemberDetail";
import Events from "./pages/Events";
import CalendarPage from "./pages/CalendarPage";
import Attendance from "./pages/Attendance";
import Schedules from "./pages/Schedules";
import Ministries from "./pages/Ministries";
import Reports from "./pages/Reports";
import Checkin from "./pages/Checkin";
import { Users, ChurchSettings } from "./pages/Admin";
import ConsoleLayout from "./pages/console/ConsoleLayout";
import ConsoleOverview from "./pages/console/Overview";
import RolesAccess from "./pages/console/RolesAccess";
import ConsoleChurches from "./pages/console/Churches";
import PortalLayout from "./pages/portal/PortalLayout";
import PortalHome from "./pages/portal/Home";
import PortalEvents from "./pages/portal/Events";
import PortalAttendance from "./pages/portal/Attendance";
import PortalProfile from "./pages/portal/Profile";

function HomeRedirect() {
  const { user, church, loading } = useAuth();
  const { pathname } = useLocation();
  // "/" has no sidebar; send people to /dashboard, which is rendered inside the layout.
  const dashboard = pathname === "/" ? <Navigate to="/dashboard" replace /> : <Dashboard />;
  if (loading) return <div className="loading-screen">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "member") return <Navigate to="/portal" replace />;
  if (user.role === "system_admin") {
    if (!church) return <Navigate to="/console" replace />;
    return dashboard;
  }
  if (!church) return <Navigate to="/setup" replace />;
  return dashboard;
}

function WebsiteRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/download" replace />} />
        <Route path="/download" element={<DownloadPage />} />
        <Route path="/manual" element={<UserManualPage />} />
        <Route path="/privacy-policy" element={<LegalPage document="privacy" />} />
        <Route path="/terms-of-service" element={<LegalPage document="terms" />} />
        <Route path="*" element={<Navigate to="/download" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function DesktopRoutes() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/download" element={<DownloadPage />} />
          <Route path="/manual" element={<UserManualPage />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/accept-invite" element={<AcceptInvitation />} />
          <Route path="/setup" element={<ChurchSetup />} />
          <Route path="/checkin" element={<Checkin />} />
          <Route path="/privacy-policy" element={<LegalPage document="privacy" />} />
          <Route path="/terms-of-service" element={<LegalPage document="terms" />} />
          <Route
            element={
              <Protected>
                <Layout />
              </Protected>
            }
          >
            <Route path="/dashboard" element={<HomeRedirect />} />
            <Route path="/members" element={<Members />} />
            <Route path="/members/:id" element={<MemberDetail />} />
            <Route path="/events" element={<Events />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/schedules" element={<Schedules />} />
            <Route path="/ministries" element={<Ministries />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/church" element={<ChurchSettings />} />
            <Route path="/users" element={<Users />} />
            <Route path="/access" element={<RolesAccess />} />
            <Route path="/account" element={<Account />} />
          </Route>
          <Route
            element={
              <Protected>
                <ConsoleLayout />
              </Protected>
            }
          >
            <Route path="/console" element={<ConsoleOverview />} />
            <Route path="/console/churches" element={<ConsoleChurches />} />
            <Route path="/console/account" element={<Account />} />
            <Route path="/console/church" element={<Navigate to="/console/churches" replace />} />
          </Route>
          <Route
            element={
              <Protected>
                <PortalLayout />
              </Protected>
            }
          >
            <Route path="/portal" element={<PortalHome />} />
            <Route path="/portal/events" element={<PortalEvents />} />
            <Route path="/portal/attendance" element={<PortalAttendance />} />
            <Route path="/portal/profile" element={<PortalProfile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default function App() {
  return isDesktopApp() ? <DesktopRoutes /> : <WebsiteRoutes />;
}
