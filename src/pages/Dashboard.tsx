import { useEffect, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import {
  apiService,
  Appointment,
  Profile as GlobalProfile,
  Screening,
  Prescription,
  Invoice,
  MedicalHistory,
  ClinicSettings
} from "@/lib/api";
import { TIME_SLOTS_WEEKDAY, TIME_SLOTS_SATURDAY } from "@/lib/clinic";
import { getGoogleCalendarUrl } from "@/lib/calendar";
import { toast } from "sonner";
import {
  CalendarPlus, CalendarX, Calendar, Clock, FileText, Loader2,
  User, Star, RefreshCw, ShieldCheck, ArrowRight, History, Eye,
  CheckCircle2, ChevronRight, LayoutDashboard, CreditCard, ClipboardList,
  LogOut, Settings, Bell, Menu, X, Megaphone
} from "lucide-react";
import { cn } from "@/lib/utils";

// Using types from api.ts

const statusStyles: Record<Appointment["status"], string> = {
  pending: "bg-yellow-100 text-yellow-900 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-900 border-blue-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  completed: "bg-green-100 text-green-900 border-green-200",
};

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<GlobalProfile | null>(null);
  const [medicalHistory, setMedicalHistory] = useState<MedicalHistory | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [reschedule, setReschedule] = useState<Appointment | null>(null);
  const [rNew, setRNew] = useState({ date: "", time: "" });
  const [rSaving, setRSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "profile" | "appointments" | "records" | "billing">("overview");
  const [clinicSettings, setClinicSettings] = useState<ClinicSettings | null>(null);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [welcomeAlert, setWelcomeAlert] = useState<{ title: string; message: string } | null>(null);

  const adminUrl = import.meta.env.VITE_ADMIN_URL || (import.meta.env.PROD ? "https://admin.novaeyecareservice.com" : "/admin");
  const isAdminExternal = adminUrl.startsWith("http://") || adminUrl.startsWith("https://");

  useEffect(() => {
    const justRegistered = sessionStorage.getItem("nova_just_registered");
    const justLoggedIn = sessionStorage.getItem("nova_just_logged_in");
    if (justRegistered) {
      setWelcomeAlert({
        title: "Welcome to NOVA Eye Care!",
        message: "Your patient account has been created successfully. You can now book appointments, view your medical history, and access prescriptions."
      });
      sessionStorage.removeItem("nova_just_registered");
    } else if (justLoggedIn) {
      setWelcomeAlert({
        title: "Welcome Back!",
        message: "You have successfully logged in to your NOVA Eye Care portal."
      });
      sessionStorage.removeItem("nova_just_logged_in");
    }
  }, []);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      if (isAdminExternal) {
        window.location.href = adminUrl;
      } else {
        navigate(adminUrl, { replace: true });
      }
    }
  }, [authLoading, user, isAdmin, navigate, isAdminExternal, adminUrl]);

  useEffect(() => {
    if (!user || isAdmin) return;
    const fetchData = async () => {
      setLoading(true);
      try {
        const [appts, prof, screens, pres, inv, medHist, settingsData] = await Promise.all([
          apiService.appointments.getAll(),
          apiService.profiles.getMe(),
          apiService.medical.getScreenings(),
          apiService.prescriptions.mine(),
          apiService.invoices.mine(),
          apiService.medical.getHistory(),
          apiService.settings.get().catch(() => null)
        ]);
        
        setAppointments(appts || []);
        setProfile(prof || null);
        setScreenings(screens || []);
        setPrescriptions(pres || []);
        setInvoices(inv || []);
        setMedicalHistory((medHist as MedicalHistory) || null);
        setClinicSettings(settingsData || null);
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
        toast.error("Could not load dashboard information.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, isAdmin]);

  const handleDismissAnnouncement = () => {
    setAnnouncementDismissed(true);
  };

  const cancelAppointment = async (a: Appointment) => {
    if (!confirm("Cancel this appointment?")) return;
    try {
      await apiService.appointments.updateStatus(a.id, "cancelled");
      toast.success("Appointment cancelled");
      // Refresh local state
      setAppointments(prev => prev.map(apt => apt.id === a.id ? { ...apt, status: "cancelled" } : apt));
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || "Failed to cancel appointment");
    }
  };

  const submitReschedule = async () => {
    if (!reschedule || !rNew.date || !rNew.time) return;
    setRSaving(true);
    try {
      await apiService.appointments.update(reschedule.id, {
        appointmentDate: rNew.date,
        appointmentTime: rNew.time
      });
      toast.success("Rescheduled — awaiting confirmation");
      // Refresh local state or refetch
      setAppointments(prev => prev.map(apt => apt.id === reschedule.id ? { 
        ...apt, 
        appointmentDate: rNew.date, 
        appointmentTime: rNew.time,
        status: "pending" 
      } : apt));
      setReschedule(null);
      setRNew({ date: "", time: "" });
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || "Failed to reschedule");
    } finally {
      setRSaving(false);
    }
  };

  const today = new Date(new Date().toDateString());
  const upcoming = appointments.filter((a) => a.status !== "cancelled" && a.status !== "completed" && new Date(a.appointmentDate) >= today);
  const past = appointments.filter((a) => !upcoming.includes(a));

  const minDate = new Date().toISOString().split("T")[0];
  const rDay = rNew.date ? new Date(rNew.date).getDay() : null;
  const rSlots = rDay === 6 ? TIME_SLOTS_SATURDAY : TIME_SLOTS_WEEKDAY;
  const rSunday = rDay === 0;

  if (authLoading) {
    return (
      <Layout>
        <div className="container py-32 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-slate-300" /></div>
      </Layout>
    );
  }

  const navItems = [
    { id: "overview", label: "Overview", shortLabel: "Overview", icon: LayoutDashboard },
    { id: "appointments", label: "Appointments", shortLabel: "Visits", icon: Calendar },
    { id: "records", label: "Medical Records", shortLabel: "Records", icon: ClipboardList },
    { id: "billing", label: "Invoices & Billing", shortLabel: "Billing", icon: CreditCard },
    { id: "profile", label: "My Profile", shortLabel: "Profile", icon: User },
  ] as const;

  return (
    <Layout>
      <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
        {/* Desktop Portal Sidebar (hidden on mobile, visible on lg screens) */}
        <aside className="hidden lg:flex lg:w-64 bg-white border-r border-slate-200 flex-col shrink-0">
          <div className="p-6 border-b border-slate-100 flex items-center gap-3">
            <div className="h-10 w-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Patient Portal</p>
              <h2 className="font-bold text-slate-900 truncate max-w-[120px]">{profile?.fullName?.split(' ')[0] || "Patient"}</h2>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as typeof activeTab)}
                className={cn(
                  "w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold transition-all",
                  activeTab === item.id 
                    ? "bg-primary text-white shadow-sm" 
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <div className="flex items-center gap-3">
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </div>
                {item.id === "appointments" && upcoming.length > 0 && (
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-extrabold",
                    activeTab === item.id ? "bg-white/20 text-white" : "bg-primary/10 text-primary"
                  )}>
                    {upcoming.length}
                  </span>
                )}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-slate-100 space-y-2">
            <Button asChild variant="ghost" className="w-full justify-start rounded-xl font-bold text-slate-500 hover:text-primary h-11">
              <Link to="/profile"><Settings className="h-4 w-4 mr-3" /> Profile Settings</Link>
            </Button>
            {isAdmin && (
              <Button asChild variant="ghost" className="w-full justify-start rounded-xl font-bold text-slate-500 hover:text-primary h-11">
                {isAdminExternal ? (
                  <a href={adminUrl}><ShieldCheck className="h-4 w-4 mr-3" /> Admin Portal</a>
                ) : (
                  <Link to="/admin"><ShieldCheck className="h-4 w-4 mr-3" /> Admin Portal</Link>
                )}
              </Button>
            )}
          </div>
        </aside>

        {/* Mobile Portal Header & Sticky Tabs Navigation (< lg screens) */}
        <div className="lg:hidden w-full bg-white border-b border-slate-200">
          <div className="px-4 py-3 flex items-center justify-between gap-3 border-b border-slate-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 bg-primary/10 rounded-xl flex items-center justify-center shrink-0">
                <User className="h-4 w-4 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Patient Portal</p>
                <h2 className="font-bold text-slate-900 text-sm truncate">{profile?.fullName || "Patient Portal"}</h2>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button asChild size="sm" variant="ghost" className="h-9 w-9 p-0 rounded-xl text-slate-500 hover:text-primary">
                <Link to="/profile" title="Profile Settings"><Settings className="h-4 w-4" /></Link>
              </Button>
              {isAdmin && (
                <Button asChild size="sm" variant="ghost" className="h-9 w-9 p-0 rounded-xl text-slate-500 hover:text-primary">
                  {isAdminExternal ? (
                    <a href={adminUrl} title="Admin Portal"><ShieldCheck className="h-4 w-4" /></a>
                  ) : (
                    <Link to="/admin" title="Admin Portal"><ShieldCheck className="h-4 w-4" /></Link>
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* Sticky horizontal pill navigation */}
          <div className="sticky top-16 z-30 bg-white/95 backdrop-blur-md px-3 py-2.5 overflow-x-auto no-scrollbar scroll-smooth">
            <div className="flex items-center gap-1.5 min-w-max">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                const Icon = item.icon;
                const badgeCount = 
                  item.id === "appointments" ? upcoming.length :
                  item.id === "records" ? (screenings.length + prescriptions.length) :
                  item.id === "billing" ? invoices.filter(i => i.status !== "paid").length :
                  undefined;

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as typeof activeTab)}
                    className={cn(
                      "flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                      isActive
                        ? "bg-primary text-white shadow-sm"
                        : "bg-slate-100/90 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.shortLabel}</span>
                    {typeof badgeCount === "number" && badgeCount > 0 && (
                      <span className={cn(
                        "ml-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-extrabold leading-tight",
                        isActive ? "bg-white/25 text-white" : "bg-slate-200 text-slate-700"
                      )}>
                        {badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <main className="flex-1 px-4 py-6 sm:p-6 lg:p-10 max-w-6xl mx-auto w-full min-w-0">
          {/* Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                {navItems.find(n => n.id === activeTab)?.label}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {activeTab === "overview" && "View your upcoming visits, recent clinical reports, and quick actions."}
                {activeTab === "appointments" && "Manage your scheduled visits, reschedule, or add to your calendar."}
                {activeTab === "records" && "Access your visual acuity screening reports and prescriptions."}
                {activeTab === "billing" && "Review your invoices, payment receipts, and balance records."}
                {activeTab === "profile" && "Personal demographics and general medical background information."}
              </p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <Button asChild className="w-full sm:w-auto rounded-xl font-bold bg-primary hover:bg-primary/90 text-white px-5 h-11 shadow-sm transition-transform active:scale-[0.98]">
                <Link to="/book" className="flex items-center justify-center">
                  <CalendarPlus className="h-4 w-4 mr-2 shrink-0" /> Book Appointment
                </Link>
              </Button>
            </div>
          </div>

          {welcomeAlert && (
            <Card className="mb-6 p-4 sm:p-5 bg-emerald-50 border-emerald-200 rounded-2xl flex items-start sm:items-center justify-between gap-3 sm:gap-4 shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0 pr-2">
                <div className="h-10 w-10 sm:h-11 sm:w-11 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 shrink-0 mt-0.5 sm:mt-0">
                  <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-emerald-900 text-sm sm:text-base">{welcomeAlert.title}</h3>
                  <p className="text-xs sm:text-sm text-emerald-700 mt-0.5 leading-relaxed">{welcomeAlert.message}</p>
                </div>
              </div>
              <button 
                onClick={() => setWelcomeAlert(null)}
                className="text-emerald-500 hover:text-emerald-700 p-1.5 rounded-lg hover:bg-emerald-100/50 transition-colors shrink-0 -mr-1"
                aria-label="Dismiss alert"
              >
                <X className="h-4 w-4" />
              </button>
            </Card>
          )}

          {profile && !profile.registrationCompleted && (
            <Card className="mb-8 p-4 sm:p-6 bg-amber-50 border-amber-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
                <div className="h-10 w-10 sm:h-12 sm:w-12 bg-amber-100 rounded-full flex items-center justify-center text-amber-600 shrink-0 mt-0.5 sm:mt-0">
                  <User className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div>
                  <h3 className="font-bold text-amber-900 text-sm sm:text-base">Complete Your Patient Registration</h3>
                  <p className="text-xs sm:text-sm text-amber-700 mt-0.5">Required for us to process your clinical records correctly.</p>
                </div>
              </div>
              <Button asChild className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white rounded-xl px-5 font-bold h-11 shrink-0 shadow-sm">
                <Link to="/register-patient" className="flex items-center justify-center">Complete Now <ArrowRight className="h-4 w-4 ml-2" /></Link>
              </Button>
            </Card>
          )}

          {/* Tab Content */}
          <div className="space-y-6 sm:space-y-8">
            {activeTab === "overview" && (
              <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-500">
                {clinicSettings && clinicSettings.showAnnouncement && clinicSettings.announcementBody && !announcementDismissed && (
                  <Card className="relative overflow-hidden border border-indigo-500/30 bg-gradient-to-r from-indigo-700 via-primary to-indigo-800 text-white p-4 sm:p-6 rounded-2xl shadow-sm group">
                    <div className="flex items-start gap-3 sm:gap-4 pr-8 sm:pr-10 z-10">
                      <div className="p-2.5 sm:p-3 bg-white/10 rounded-xl border border-white/20 text-white shrink-0 group-hover:scale-105 transition-transform duration-200">
                        <Megaphone className="h-5 w-5 sm:h-6 sm:w-6" />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <Badge className="bg-white/15 text-white border-none px-2 py-0.5 text-[9px] uppercase tracking-wider font-extrabold">
                          Clinic Announcement
                        </Badge>
                        <h3 className="text-base sm:text-lg font-bold tracking-tight">
                          {clinicSettings.announcementTitle || "Important Notice"}
                        </h3>
                        <p className="text-white/90 text-xs sm:text-sm leading-relaxed max-w-2xl font-medium break-words">
                          {clinicSettings.announcementBody}
                        </p>
                      </div>
                    </div>
                    
                    <button 
                      onClick={handleDismissAnnouncement}
                      className="absolute top-3 right-3 sm:top-4 sm:right-4 p-1.5 hover:bg-white/15 text-white/80 hover:text-white rounded-full transition-colors z-10"
                      aria-label="Dismiss announcement"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </Card>
                )}

                <div className="grid gap-6 lg:grid-cols-2">
                  <div className="space-y-6 sm:space-y-8">
                    <SectionTitle title="Next Appointment" />
                    {upcoming.length > 0 ? (
                      <AppointmentCard a={upcoming[0]} onCancel={cancelAppointment} onReschedule={(x) => { setReschedule(x); setRNew({ date: x.appointmentDate, time: x.appointmentTime }); }} canManage />
                    ) : (
                      <EmptyState icon={Calendar} title="No upcoming visits" desc="You don't have any appointments scheduled yet." actionLabel="Schedule Now" actionLink="/book" />
                    )}

                    <SectionTitle title="Quick Actions" />
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <QuickActionCard icon={History} label="Medical History" sub="Update your profile" link="/medical-history" color="bg-blue-50 text-blue-600" />
                      <QuickActionCard icon={Star} label="Write Review" sub="Share your experience" link="/reviews" color="bg-yellow-50 text-yellow-600" />
                    </div>
                  </div>

                  <div className="space-y-6 sm:space-y-8">
                    <SectionTitle title="Recent Records" />
                    {screenings.length > 0 ? (
                      <div className="space-y-3.5 sm:space-y-4">
                        {screenings.slice(0, 2).map(s => <ScreeningCard key={s.id} s={s} />)}
                        <Button variant="ghost" onClick={() => setActiveTab("records")} className="w-full font-bold text-primary h-11 rounded-xl">View All Records <ChevronRight className="h-4 w-4 ml-1" /></Button>
                      </div>
                    ) : (
                      <EmptyState icon={ClipboardList} title="No records found" desc="Your clinical reports will appear here after your first visit." />
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "profile" && (
              <div className="grid gap-6 lg:grid-cols-2 animate-in fade-in duration-500">
                <div className="space-y-5 sm:space-y-6">
                  <SectionTitle title="Personal Information" />
                  <Card className="p-4 sm:p-6 rounded-2xl border-slate-200 bg-white shadow-xs">
                    <div className="space-y-3.5 sm:space-y-4">
                      <ProfileField label="Full Name" value={profile?.fullName} />
                      <ProfileField label="Email Address" value={profile?.email} />
                      <ProfileField label="Phone Number" value={profile?.phone} />
                      <ProfileField label="Gender" value={profile?.gender} />
                      <ProfileField label="Date of Birth" value={profile?.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString('en-GB') : undefined} />
                      <ProfileField label="Nationality" value={profile?.nationality} />
                      <ProfileField label="Blood Group" value={profile?.bloodGroup} />
                      <ProfileField label="Home Address" value={profile?.address} />
                    </div>
                  </Card>
                  
                  <SectionTitle title="Emergency Contact" />
                  <Card className="p-4 sm:p-6 rounded-2xl border-slate-200 bg-white shadow-xs">
                    <div className="space-y-3.5 sm:space-y-4">
                      <ProfileField label="Contact Name" value={profile?.emergencyContactName} />
                      <ProfileField label="Phone Number" value={profile?.emergencyContactPhone} />
                    </div>
                  </Card>
                </div>

                <div className="space-y-5 sm:space-y-6">
                  <SectionTitle title="Medical History" />
                  <Card className="p-4 sm:p-6 rounded-2xl border-slate-200 bg-white shadow-xs">
                    {medicalHistory ? (
                      <div className="space-y-3.5 sm:space-y-4">
                        <ProfileField label="Ocular History" value={medicalHistory.ocularHistory} />
                        <ProfileField label="Systemic Conditions" value={medicalHistory.systemicConditions} />
                        <ProfileField label="Current Medications" value={medicalHistory.currentMedications} />
                        <ProfileField label="Family Eye History" value={medicalHistory.familyEyeHistory} />
                        <ProfileField label="Allergies" value={medicalHistory.allergies} />
                      </div>
                    ) : (
                      <div className="text-sm text-slate-500 italic py-2">No medical history on file.</div>
                    )}
                  </Card>

                  <div className="pt-2">
                    <Button asChild variant="outline" className="w-full h-11 sm:h-12 rounded-xl font-bold border-slate-200 hover:border-primary hover:text-primary transition-colors">
                      <Link to="/profile"><Settings className="h-4 w-4 mr-2" /> Edit Profile Information</Link>
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "appointments" && (
              <div className="space-y-8 sm:space-y-10">
                <div>
                  <SectionTitle title="Upcoming" />
                  {loading ? <Loader /> : upcoming.length === 0 ? <EmptyState icon={Calendar} title="Clear Schedule" desc="No upcoming visits found." actionLabel="Book Appointment" actionLink="/book" /> : (
                    <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2">
                      {upcoming.map(a => <AppointmentCard key={a.id} a={a} onCancel={cancelAppointment} onReschedule={(x) => { setReschedule(x); setRNew({ date: x.appointmentDate, time: x.appointmentTime }); }} canManage />)}
                    </div>
                  )}
                </div>
                {past.length > 0 && (
                  <div>
                    <SectionTitle title="Past Visits" />
                    <div className="grid gap-3.5 sm:gap-4 sm:grid-cols-2 opacity-80">
                      {past.map(a => <AppointmentCard key={a.id} a={a} onCancel={() => {}} onReschedule={() => {}} />)}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "records" && (
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <SectionTitle title="Screening Reports" />
                  {screenings.length === 0 ? <EmptyState icon={Eye} title="No screenings" desc="No diagnostic records available." /> : (
                    <div className="space-y-3.5 sm:space-y-4">
                      {screenings.map(s => <ScreeningCard key={s.id} s={s} />)}
                    </div>
                  )}
                </div>
                <div>
                  <SectionTitle title="Active Prescriptions" />
                  {prescriptions.length === 0 ? <EmptyState icon={FileText} title="No prescriptions" desc="Your active prescriptions will be listed here." /> : (
                    <div className="space-y-3.5 sm:space-y-4">
                      {prescriptions.map(p => (
                        <Card key={p.id} className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                          <div className="flex justify-between items-start mb-3 gap-2">
                            <h4 className="font-bold text-slate-900 text-sm sm:text-base">{p.doctorName}</h4>
                            <span className="text-[10px] font-bold text-slate-400 shrink-0">{new Date(p.issuedAt).toLocaleDateString('en-GB')}</span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap leading-relaxed">{p.prescriptionDetails}</p>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "billing" && (
              <div className="max-w-3xl">
                <SectionTitle title="Invoices" />
                {invoices.length === 0 ? <EmptyState icon={CreditCard} title="Clear Balance" desc="No invoices or pending payments found." /> : (
                  <div className="space-y-3 sm:space-y-4">
                    {invoices.map(inv => (
                      <Card key={inv.id} className="p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white shadow-xs">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="h-10 w-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 shrink-0">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-slate-900 text-sm sm:text-base truncate">{inv.description}</h4>
                            <p className="text-xs text-slate-400 mt-0.5">{new Date(inv.createdAt).toLocaleDateString('en-GB')}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-1 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <p className="font-bold text-base sm:text-lg text-slate-900">GH₵ {inv.amount}</p>
                          <Badge variant={inv.status === 'paid' ? 'secondary' : 'outline'} className={cn("rounded-md uppercase text-[9px] font-bold px-2 py-0.5", inv.status === 'paid' && "bg-green-50 text-green-700 border-green-100")}>
                            {inv.status}
                          </Badge>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Reschedule Dialog (Mobile Optimized) */}
      <Dialog open={!!reschedule} onOpenChange={(o) => !o && setReschedule(null)}>
        <DialogContent className="rounded-2xl p-5 sm:p-8 max-w-md w-[calc(100vw-2rem)] sm:w-full max-h-[90vh] overflow-y-auto border-none shadow-2xl">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-lg sm:text-xl font-bold">Reschedule Visit</DialogTitle>
            <DialogDescription className="text-xs font-bold text-primary uppercase">{reschedule?.service}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 sm:space-y-6">
            <div className="space-y-1.5 sm:space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 ml-1">New Date</Label>
              <Input type="date" min={minDate} value={rNew.date} onChange={(e) => setRNew({ ...rNew, date: e.target.value, time: "" })} className="rounded-xl h-11 sm:h-12 border-slate-200 text-sm" />
              {rSunday && <p className="text-[10px] font-bold text-red-500 ml-1">Closed on Sundays</p>}
            </div>
            <div className="space-y-1.5 sm:space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500 ml-1">Available Slots</Label>
              <Select value={rNew.time} onValueChange={(v) => setRNew({ ...rNew, time: v })} disabled={!rNew.date || rSunday}>
                <SelectTrigger className="rounded-xl h-11 sm:h-12 border-slate-200 text-sm"><SelectValue placeholder="Choose a time" /></SelectTrigger>
                <SelectContent className="rounded-xl max-h-56">
                  {rSlots.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter className="mt-6 sm:mt-8 flex flex-col sm:flex-row gap-2">
            <Button onClick={submitReschedule} disabled={!rNew.date || !rNew.time || rSaving} className="w-full rounded-xl font-bold h-11 sm:h-12 order-1 sm:order-2">
              {rSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Change"}
            </Button>
            <Button variant="ghost" onClick={() => setReschedule(null)} className="w-full rounded-xl font-bold text-slate-500 h-11 sm:h-12 order-2 sm:order-1">Cancel</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

const SectionTitle = ({ title }: { title: string }) => (
  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-3 sm:mb-4 ml-1">{title}</h2>
);

const QuickActionCard = ({ icon: Icon, label, sub, link, color }: { icon: React.ElementType, label: string, sub: string, link: string, color: string }) => (
  <Link to={link} className="block group h-full">
    <Card className="p-3.5 sm:p-4 rounded-2xl border border-slate-200 hover:border-primary/30 hover:shadow-md transition-all active:scale-[0.98] h-full flex flex-col justify-between bg-white">
      <div className={cn("h-10 w-10 rounded-xl flex items-center justify-center mb-3 group-hover:scale-105 transition-transform shrink-0", color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <h4 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug">{label}</h4>
        <p className="text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase mt-0.5">{sub}</p>
      </div>
    </Card>
  </Link>
);

const EmptyState = ({ icon: Icon, title, desc, actionLabel, actionLink }: { icon: React.ElementType, title: string, desc: string, actionLabel?: string, actionLink?: string }) => (
  <Card className="p-6 sm:p-10 text-center border-dashed border-2 rounded-2xl bg-white/50 flex flex-col items-center justify-center">
    <div className="h-12 w-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mb-4">
      <Icon className="h-6 w-6" />
    </div>
    <h3 className="font-bold text-slate-900 text-sm sm:text-base mb-1">{title}</h3>
    <p className="text-xs text-slate-500 mb-5 italic max-w-[240px] leading-relaxed">{desc}</p>
    {actionLabel && (
      <Button asChild size="sm" className="rounded-xl font-bold h-10 px-4">
        <Link to={actionLink}>{actionLabel}</Link>
      </Button>
    )}
  </Card>
);

const Loader = () => (
  <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-slate-200" /></div>
);

const ScreeningCard = ({ s }: { s: Screening }) => (
  <Card className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white hover:shadow-md transition-shadow">
    <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
      <Badge variant="outline" className="rounded-md font-bold text-[10px] uppercase text-slate-500 bg-slate-50 border-slate-100 px-2 py-0.5">
        {new Date(s.screeningDate).toLocaleDateString('en-GB')}
      </Badge>
      <div className="flex gap-1.5">
        <Badge variant="secondary" className="rounded-md text-[9px] font-bold bg-blue-50 text-blue-600 border-blue-100">R: {s.vaRightEye || '-'}</Badge>
        <Badge variant="secondary" className="rounded-md text-[9px] font-bold bg-purple-50 text-purple-600 border-purple-100">L: {s.vaLeftEye || '-'}</Badge>
      </div>
    </div>
    <h4 className="font-bold text-xs sm:text-sm mb-1 text-slate-900">Diagnosis</h4>
    <p className="text-xs sm:text-sm text-slate-600 italic line-clamp-2 leading-relaxed">"{s.diagnosis || "Consultation record saved."}"</p>
  </Card>
);

const AppointmentCard = ({ a, onCancel, onReschedule, canManage }: {
  a: Appointment;
  onCancel: (a: Appointment) => void;
  onReschedule: (a: Appointment) => void;
  canManage?: boolean;
}) => (
  <Card className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs hover:shadow-md transition-all">
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 mb-4">
      <div className="flex items-start gap-3 sm:gap-4 min-w-0">
        <div className={cn("h-11 w-11 sm:h-12 sm:w-12 rounded-xl flex items-center justify-center shrink-0 border", 
          a.status === 'confirmed' ? "bg-blue-50 text-blue-600 border-blue-100" : "bg-slate-50 text-slate-400 border-slate-100")}>
          {a.status === 'confirmed' ? <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" /> : <Clock className="h-5 w-5 sm:h-6 sm:w-6" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
            <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-snug break-words">{a.service}</h3>
            {a.appointmentType && (
              <Badge className={cn("rounded-md text-[7px] sm:text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 border shrink-0", 
                a.appointmentType === 'virtual' 
                  ? "bg-indigo-50 text-indigo-700 border-indigo-100" 
                  : "bg-teal-50 text-teal-700 border-teal-100")} 
                variant="outline"
              >
                {a.appointmentType === 'virtual' ? 'Virtual' : 'In-Person'}
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-primary shrink-0" /> {new Date(a.appointmentDate).toLocaleDateString("en-GB")}</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-primary shrink-0" /> {a.appointmentTime}</span>
            {a.doctorName && (
              <span className="flex items-center gap-1 truncate max-w-[140px]"><User className="h-3.5 w-3.5 text-primary shrink-0" /> {a.doctorName}</span>
            )}
          </div>
        </div>
      </div>
      <div className="self-start sm:self-auto shrink-0">
        <Badge className={cn("rounded-md px-2 py-0.5 sm:py-1 font-bold uppercase text-[8px] sm:text-[9px] tracking-wider", statusStyles[a.status])} variant="secondary">
          {a.status}
        </Badge>
      </div>
    </div>
    
    {canManage && a.status !== "cancelled" && a.status !== "completed" && (
      <div className="grid grid-cols-2 sm:flex gap-2 pt-3 border-t border-slate-100 mt-3">
        <Button asChild size="sm" variant="outline" className="rounded-xl font-bold text-[11px] h-10 border-slate-200 text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/60">
          <a
            href={getGoogleCalendarUrl({
              title: `Eye Exam: ${a.service} - Nova Eye Care`,
              description: `Consultation Type: ${a.appointmentType === 'virtual' ? 'Virtual (Online)' : 'In-Person (Clinic Visit)'}\nDoctor: ${a.doctorName || 'Assigned Optometrist'}\nNotes: ${a.notes || 'None'}\n\nNova Eye Care Clinic\nM7XW+5QG, Sunyani Rd, Kumasi, inside Kan Royal Filling Station, Abuakwa, Kumasi\nPhones: +233 544 172 089 / +233 246 613 184`,
              location: a.appointmentType === 'virtual' ? 'Online (Zoom/Google Meet link will be sent)' : 'Nova Eye Care Clinic, M7XW+5QG, Sunyani Rd, Kumasi, inside Kan Royal Filling Station, Abuakwa, Kumasi',
              startDateStr: a.appointmentDate,
              startTimeStr: a.appointmentTime
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center w-full h-full"
          >
            <CalendarPlus className="h-3.5 w-3.5 mr-1.5 text-indigo-500 shrink-0" /> Calendar
          </a>
        </Button>
        <Button size="sm" variant="outline" onClick={() => onReschedule(a)} className="rounded-xl font-bold text-[11px] h-10 border-slate-200 text-slate-700 hover:text-primary hover:bg-primary-soft">
          <RefreshCw className="h-3.5 w-3.5 mr-1.5 shrink-0" /> Reschedule
        </Button>
        <Button size="sm" variant="ghost" className="col-span-2 sm:col-span-1 sm:flex-1 rounded-xl font-bold text-[11px] h-10 text-slate-400 hover:text-red-600 hover:bg-red-50" onClick={() => onCancel(a)}>
          <CalendarX className="h-3.5 w-3.5 mr-1.5 shrink-0" /> Cancel
        </Button>
      </div>
    )}
  </Card>
);

const ProfileField = ({ label, value }: { label: string; value?: string | null }) => (
  <div className="flex flex-col border-b border-slate-100 pb-3 last:border-0 last:pb-0">
    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</span>
    <span className="text-xs sm:text-sm font-medium text-slate-900 break-words">{value || <span className="text-slate-300 italic">Not provided</span>}</span>
  </div>
);

export default Dashboard;
