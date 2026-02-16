import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./layout/DashboardLayout";

import StudentsBoard from "./pages/StudentsBoard";
import AdmissionBoard from "./pages/AdmissionBoard";
import Programs from "./pages/Programs";
import Universities from "./pages/Universities";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import FinancePage from "./pages/Finance";
import SettingsPage from "./pages/Settings";
import NotificationPage from "./pages/Notification";
import Marketing from "./pages/Marketing";
import Chat from "./pages/Chat";
import ApplicationsBoard from "./pages/ApplicationsBoard";
import LeadsBoard from "./pages/Leads";
import Connect from "./pages/Connect";
import UserManagement from "./pages/UserManagement";
import CommissionsPage from "./pages/Commissions";





// 🔔 Toast
import { Toaster } from "react-hot-toast";

function App() {
  return (
    <BrowserRouter>
      {/* 🔔 Toast Container (GLOBAL) */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "#111827",
            color: "#ffffff",
            borderRadius: "10px",
            fontSize: "14px",
          },
        }}
      />

      <Routes>
        {/* Login */}
        <Route path="/login" element={<Login />} />

        {/* Redirect root */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Dashboard Layout */}
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/team" element={<UserManagement />} />
          <Route path="/leads" element={<LeadsBoard />} />
          <Route path="/students-board" element={<StudentsBoard />} />
          <Route path="/admission-board" element={<AdmissionBoard />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/universities" element={<Universities />} />
          <Route path="/Applications-board" element={<ApplicationsBoard />} />
          <Route path="/Finance" element={<FinancePage />} />
          <Route path="/commissions" element={<CommissionsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notification" element={<NotificationPage />} />
          <Route path="/marketing" element={<Marketing />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/connect" element={<Connect />} />
        </Route>

        {/* Not Found */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;