import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminLayout from "@/components/admin/AdminLayout";
import Login from "@/components/Login";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Dashboard from "./pages/admin/Dashboard";
import ClientsSection from "./pages/admin/ClientsSection";
import SubscriptionsSection from "./pages/admin/SubscriptionsSection";
import ServicesSection from "./pages/admin/ServicesSection";
import ScheduleSection from "./pages/admin/ScheduleSection";
import TrainersSection from "./pages/admin/TrainersSection";
import BookingsSection from "./pages/admin/BookingsSection";
import VisitsSection from "./pages/admin/VisitsSection";
import PaymentsSection from "./pages/admin/PaymentsSection";
import InventorySection from "./pages/admin/InventorySection";
import StockSection from "./pages/admin/StockSection";
import ProgramsSection from "./pages/admin/ProgramsSection";
import ReviewsSection from "./pages/admin/ReviewsSection";
import ShiftsSection from "./pages/admin/ShiftsSection";
import ReportsSection from "./pages/admin/ReportsSection";
import AuditSection from "./pages/admin/AuditSection";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider delayDuration={200}>
      <Toaster />
      <Sonner position="top-right" richColors />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="clients" element={<ClientsSection />} />
                <Route path="subscriptions" element={<SubscriptionsSection />} />
                <Route path="services" element={<ServicesSection />} />
                <Route path="schedule" element={<ScheduleSection />} />
                <Route path="trainers" element={<TrainersSection />} />
                <Route path="bookings" element={<BookingsSection />} />
                <Route path="visits" element={<VisitsSection />} />
                <Route path="payments" element={<PaymentsSection />} />
                <Route path="inventory" element={<InventorySection />} />
                <Route path="stock" element={<StockSection />} />
                <Route path="programs" element={<ProgramsSection />} />
                <Route path="reviews" element={<ReviewsSection />} />
                <Route path="shifts" element={<ShiftsSection />} />
                <Route path="reports" element={<ReportsSection />} />
                <Route path="audit" element={<AuditSection />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
