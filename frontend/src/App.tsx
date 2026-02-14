import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import DashboardLayout from "./layout/DashboardLayout";
import Dashboard from "./pages/Dashboard";

import Login from "./pages/Login";

import Connect from "./pages/Connect";
import Chat from "./pages/Chat";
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
          <Route path="/connect" element={<Connect />} />
          <Route path="/chat" element={<Chat />} />
          </Route>

        {/* Not Found */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
// import StudentsBoard from "./pages/StudentsBoard";
// import AdmissionBoard from "./pages/AdmissionBoard";
// import Programs from "./pages/Programs";
// import Universities from "./pages/Universities";

// import Login from "./pages/Login";
// import FinancePage from "./pages/Finance";
// import SettingsPage from "./pages/Settings";
// import NotificationPage from "./pages/Notification";
// import Marketing from "./pages/Marketing";
// import Chat from "./pages/Chat";
// import ApplicationsBoard from "./pages/ApplicationsBoard";
// import LeadsBoard from "./pages/Leads";
// import Inbox from "./pages/Inbox";

{/* <Route path="/leads" element={<LeadsBoard />} />
          <Route path="/students-board" element={<StudentsBoard />} />
          <Route path="/admission-board" element={<AdmissionBoard />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/universities" element={<Universities />} />
          <Route path="/applications-board" element={<ApplicationsBoard />} />
          <Route path="/finance" element={<FinancePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notification" element={<NotificationPage />} />
          <Route path="/marketing" element={<Marketing />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/inbox" element={<Inbox />} /> */}