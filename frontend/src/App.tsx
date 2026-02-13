import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import DashboardLayout from "./layout/DashboardLayout";
import Dashboard from "./pages/Dashboard";

import Connect from "./pages/Connect";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import Terms from "./pages/Terms";
import DataDeletion from "./pages/DataDeletion";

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
        {/* ✅ Default */}
        <Route path="/" element={<Navigate to="/connect" replace />} />

        {/* ✅ Pages that should show LEFT SIDEBAR */}
        <Route element={<DashboardLayout />}>
          <Route path="/connect" element={<Connect />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Route>

        {/* ✅ Public pages (NO sidebar) */}
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/data-deletion" element={<DataDeletion />} />

        {/* Not Found */}
        <Route path="*" element={<Navigate to="/connect" replace />} />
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