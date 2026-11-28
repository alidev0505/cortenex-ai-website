import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AdminAuthProvider } from "./context/AdminAuthContext";
import AdminGuard from "./components/AdminGuard";
import AdminLayout from "./components/AdminLayout";
import AdminLogin from "./pages/AdminLogin";
import AdminOverview from "./pages/AdminOverview";
import AdminProjectsList from "./pages/AdminProjectsList";
import AdminProjectEditor from "./pages/AdminProjectEditor";
import AdminSEOManagement from "./pages/AdminSEOManagement";
import AdminEnquiries from "./pages/AdminEnquiries";
import AdminNewsletter from "./pages/AdminNewsletter";
import AdminAccount from "./pages/AdminAccount";
import AdminLogs from "./pages/AdminLogs";
import AdminHealth from "./pages/AdminHealth";
import AdminGeo from "./pages/AdminGeo";
import AdminAeo from "./pages/AdminAeo";
import AdminSxo from "./pages/AdminSxo";
import AdminCro from "./pages/AdminCro";
import AdminOptimizer from "./pages/AdminOptimizer";

export default function AdminRoutes() {
  return (
    <AdminAuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />

        <Route
          path=""
          element={
            <AdminGuard>
              <AdminLayout />
            </AdminGuard>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="overview" element={<Navigate to="/admin" replace />} />
          <Route path="projects" element={<AdminProjectsList />} />
          <Route path="projects/new" element={<AdminProjectEditor />} />
          <Route path="projects/edit/:id" element={<AdminProjectEditor />} />
          <Route path="enquiries" element={<AdminEnquiries />} />
          <Route path="newsletter" element={<AdminNewsletter />} />
          <Route path="seo" element={<AdminSEOManagement />} />
          <Route path="growth/geo" element={<AdminGeo />} />
          <Route path="growth/aeo" element={<AdminAeo />} />
          <Route path="growth/sxo" element={<AdminSxo />} />
          <Route path="growth/cro" element={<AdminCro />} />
          <Route path="growth/optimizer" element={<AdminOptimizer />} />
          <Route path="logs" element={<AdminLogs />} />
          <Route path="health" element={<AdminHealth />} />
          <Route path="account" element={<AdminAccount />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </AdminAuthProvider>
  );
}
