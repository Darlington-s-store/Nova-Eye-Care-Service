import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation, Navigate } from "react-router-dom";
// Updated routes for separate premium Login & Signup screens
import { lazy, Suspense, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { apiService } from "@/lib/api";
import { AuthProvider } from "./hooks/AuthProvider";

// Route-based code splitting: each page is loaded on demand so the initial
// public bundle stays light (heavy admin/reporting libs stay in their own chunks).
const Index = lazy(() => import("./pages/Index.tsx"));
const Maintenance = lazy(() => import("./pages/Maintenance.tsx"));
const Services = lazy(() => import("./pages/Services.tsx"));
const Book = lazy(() => import("./pages/Book.tsx"));
const Contact = lazy(() => import("./pages/Contact.tsx"));
const Dvla = lazy(() => import("./pages/Dvla.tsx"));
const About = lazy(() => import("./pages/About.tsx"));
const Reviews = lazy(() => import("./pages/Reviews.tsx"));
const Privacy = lazy(() => import("./pages/Privacy.tsx"));
const Login = lazy(() => import("@/pages/Login"));
const Signup = lazy(() => import("@/pages/Signup"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword.tsx"));
const ResetPassword = lazy(() => import("./pages/ResetPassword.tsx"));
const VerifyOtp = lazy(() => import("./pages/VerifyOtp.tsx"));
const Dashboard = lazy(() => import("./pages/Dashboard.tsx"));
const Profile = lazy(() => import("./pages/Profile.tsx"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin.tsx"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview.tsx"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminAppointments = lazy(() => import("./pages/admin/AdminAppointments.tsx"));
const AdminReviews = lazy(() => import("./pages/admin/AdminReviews.tsx"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers.tsx"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications.tsx"));
const AdminChatbot = lazy(() => import("./pages/admin/AdminChatbot.tsx"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings.tsx"));
const AdminServices = lazy(() => import("./pages/admin/AdminServices.tsx"));
const AdminCMS = lazy(() => import("./pages/admin/AdminCMS.tsx"));
const AdminScreenings = lazy(() => import("./pages/admin/AdminScreenings.tsx"));
const AdminSMS = lazy(() => import("./pages/admin/AdminSMS.tsx"));
const AdminMonitoring = lazy(() => import("./pages/admin/AdminMonitoring.tsx"));
const AdminManagement = lazy(() => import("./pages/admin/AdminManagement.tsx"));
const RegisterPatient = lazy(() => import("./pages/RegisterPatient.tsx"));
const MedicalHistory = lazy(() => import("./pages/MedicalHistory.tsx"));
const Notifications = lazy(() => import("./pages/Notifications.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

const queryClient = new QueryClient();

const MaintenanceManager = ({ children }: { children: React.ReactNode }) => {
  const [maintenance, setMaintenance] = useState<boolean | null>(null);
  const location = useLocation();

  useEffect(() => {
    // Safety timeout: render the app after 5s even if the settings request hangs
    const timeout = setTimeout(() => {
      setMaintenance(prev => {
        if (prev === null) {
          console.warn("Settings check timed out — rendering app normally");
          return false;
        }
        return prev;
      });
    }, 5000);

    const check = async () => {
      try {
        const data = await apiService.settings.get();
        if (data) {
          setMaintenance(!!data.maintenanceMode);
        } else {
          setMaintenance(false);
        }
      } catch (e) {
        console.error("Failed to check maintenance mode:", e);
        setMaintenance(false);
      }
    };
    check();

    return () => clearTimeout(timeout);
  }, []);

  if (maintenance === null) return null;
  
  const isAdminPath = location.pathname.startsWith("/admin");
  const isAuthPath = ["/login", "/signup", "/forgot-password", "/reset-password"].includes(location.pathname);
  
  // Using a stable fragment container prevents DOM nodes from being "orphaned" 
  // during the abrupt switch to Maintenance mode, fixing the removeChild error.
  return (
    <>
      {maintenance && !isAdminPath && !isAuthPath ? <Maintenance /> : children}
    </>
  );
};

// Lightweight, on-brand full-height fallback shown while a route chunk loads.
const PageLoader = () => (
  <div className="flex min-h-screen w-full items-center justify-center bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" aria-label="Loading" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Suspense fallback={<PageLoader />}>
            <MaintenanceManager>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/services" element={<Services />} />
                <Route path="/book" element={<ProtectedRoute><Book /></ProtectedRoute>} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/dvla" element={<Dvla />} />
                <Route path="/about" element={<About />} />
                <Route path="/reviews" element={<Reviews />} />
                <Route path="/privacy" element={<Privacy />} />

                <Route path="/login" element={<Login />} />
                <Route path="/signup" element={<Signup />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/verify-otp" element={<VerifyOtp />} />

                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/register-patient" element={<ProtectedRoute><RegisterPatient /></ProtectedRoute>} />
                <Route path="/medical-history" element={<ProtectedRoute><MedicalHistory /></ProtectedRoute>} />
                <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminOverview /></ProtectedRoute>} />
                <Route path="/admin/analytics" element={<ProtectedRoute requireAdmin><AdminAnalytics /></ProtectedRoute>} />
                <Route path="/admin/appointments" element={<ProtectedRoute requireAdmin><AdminAppointments /></ProtectedRoute>} />
                <Route path="/admin/reviews" element={<ProtectedRoute requireAdmin><AdminReviews /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute requireAdmin><AdminUsers /></ProtectedRoute>} />
                <Route path="/admin/notifications" element={<ProtectedRoute requireAdmin><AdminNotifications /></ProtectedRoute>} />
                <Route path="/admin/chatbot" element={<ProtectedRoute requireAdmin><AdminChatbot /></ProtectedRoute>} />
                <Route path="/admin/settings" element={<ProtectedRoute requireAdmin><AdminSettings /></ProtectedRoute>} />
                <Route path="/admin/services" element={<ProtectedRoute requireAdmin><AdminServices /></ProtectedRoute>} />
                <Route path="/admin/cms" element={<ProtectedRoute requireAdmin><AdminCMS /></ProtectedRoute>} />
                <Route path="/admin/screenings" element={<ProtectedRoute requireAdmin><AdminScreenings /></ProtectedRoute>} />
                <Route path="/admin/sms" element={<ProtectedRoute requireAdmin><AdminSMS /></ProtectedRoute>} />
                <Route path="/admin/administrators" element={<ProtectedRoute requireSuperAdmin><AdminManagement /></ProtectedRoute>} />
                <Route path="/admin/monitoring" element={<ProtectedRoute requireSuperAdmin><AdminMonitoring /></ProtectedRoute>} />

                {/* SEO-01 — render the branded 404 for any unmatched route instead
                    of a blank page (the server still returns the SPA shell). */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </MaintenanceManager>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
