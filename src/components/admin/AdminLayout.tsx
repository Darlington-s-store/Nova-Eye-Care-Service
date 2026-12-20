import { ReactNode, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Star,
  MessageSquare,
  BookOpen,
  Home as HomeIcon,
  Settings,
  Briefcase,
  Eye,
  FileText,
  Settings2,
  ChevronLeft,
  LogOut,
  BarChart2,
  ShieldCheck,
  Shield
} from "lucide-react";
import logo from "@/assets/logo.jpeg";
import { NotificationBell } from "@/components/NotificationBell";
import { useAuth } from "@/hooks/useAuth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AdminNavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  superAdminOnly?: boolean;
}

const allItems: AdminNavItem[] = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart2 },
  { to: "/admin/appointments", label: "Appointments", icon: CalendarDays },
  { to: "/admin/reviews", label: "Reviews", icon: Star },
  { to: "/admin/users", label: "Patients", icon: Users },
  { to: "/admin/administrators", label: "Administrators", icon: Shield, superAdminOnly: true },
  { to: "/admin/monitoring", label: "Security & Monitor", icon: ShieldCheck, superAdminOnly: true },
  { to: "/admin/services", label: "Services", icon: Briefcase },
  { to: "/admin/screenings", label: "Eye Screenings", icon: Eye },
  { to: "/admin/notifications", label: "Notifications", icon: MessageSquare },
  { to: "/admin/sms", label: "Send SMS", icon: MessageSquare },
  { to: "/admin/chatbot", label: "Help FAQ & Chat", icon: BookOpen },
  { to: "/admin/cms", label: "Website Content", icon: FileText },
  { to: "/admin/settings", label: "Settings", icon: Settings2 },
];

const AdminSidebarInner = () => {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { isSuperAdmin } = useAuth();

  const visibleItems = allItems.filter(item => !item.superAdminOnly || isSuperAdmin);

  return (
    <Sidebar collapsible="icon" className="border-r border-slate-800 bg-slate-900 text-slate-100">
      <SidebarContent className="bg-slate-900">
        <div className={`px-6 py-6 border-b border-slate-800 ${collapsed ? "px-2" : ""}`}>
          <Link to={location.pathname.startsWith("/admin") ? "/admin" : "/"} className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg overflow-hidden shrink-0 border border-slate-800">
              <img src={logo} alt="NOVA Logo" className="h-full w-full object-contain" />
            </div>
            {!collapsed && (
              <span className="text-xl font-bold tracking-tight text-white">NOVA Admin</span>
            )}
          </Link>
        </div>
        <SidebarGroup className="px-3 py-4">
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {visibleItems.map((it) => {
                const isActive = it.end ? location.pathname === it.to : location.pathname.startsWith(it.to);
                return (
                  <SidebarMenuItem key={it.to}>
                    <SidebarMenuButton asChild className="h-12 rounded-lg hover:bg-slate-800/60 hover:text-white active:bg-slate-800/60 active:text-white">
                      <NavLink
                        to={it.to}
                        end={it.end}
                        className={`flex items-center gap-3 px-4 w-full transition-colors ${
                          isActive 
                            ? "bg-primary text-white" 
                            : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                        }`}
                      >
                        <it.icon className={`h-5 w-5 shrink-0 transition-colors ${isActive ? "text-white" : "text-slate-400 group-hover:text-white"}`} />
                        {!collapsed && <span className="font-semibold text-[15px]">{it.label}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
};

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export const AdminLayout = ({ children, title, subtitle }: AdminLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isSuperAdmin, signOut } = useAuth();

  const initials = (user?.fullName || user?.email || "Administrator")
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  
  const handleSignOut = async () => {
    // Clear local auth state first so the /admin/login bounce logic does not
    // immediately redirect an authenticated admin back to /admin.
    await signOut();
    navigate(location.pathname.startsWith("/admin") ? "/admin/login" : "/login", { replace: true });
  };

  const publicSiteUrl = import.meta.env.VITE_PUBLIC_SITE_URL || (import.meta.env.PROD ? "https://novaeyecareservice.com" : "/");
  const isExternalPublicSite = publicSiteUrl.startsWith("http://") || publicSiteUrl.startsWith("https://");

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-slate-50">
        <AdminSidebarInner />

        <div className="flex-1 flex flex-col min-w-0">
          {/* Topbar */}
          <header className="h-16 sticky top-0 z-30 border-b border-border bg-white flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="h-9 w-9 border border-border rounded-md hover:bg-muted transition-colors" />
              <div className="h-6 w-[1px] bg-border hidden sm:block" />
              <div className="hidden sm:flex items-center gap-2 text-sm">
                <span className="font-bold text-slate-900">NOVA Eye Care</span>
                <span className="text-muted-foreground">/</span>
                <span className="font-medium text-muted-foreground">Admin Console</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <NotificationBell audience="admin" />
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="h-10 pl-1.5 pr-3 flex items-center gap-2.5 rounded-lg border-border hover:bg-muted transition-colors">
                    <span className="h-7 w-7 rounded-md bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">
                      {initials}
                    </span>
                    <span className="hidden sm:flex flex-col items-start leading-tight">
                      <span className="text-xs font-bold text-slate-900">{user?.fullName || "Administrator"}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {isSuperAdmin ? "Super Admin" : "Administrator"}
                      </span>
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 p-1 rounded-lg border-border">
                  <DropdownMenuLabel className="px-3 py-2 text-xs font-bold text-muted-foreground uppercase">
                    Account Actions
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild className="cursor-pointer focus:bg-muted py-2 px-3 rounded-md">
                    {isExternalPublicSite ? (
                      <a href={publicSiteUrl} target="_blank" rel="noopener noreferrer" className="flex items-center w-full gap-2">
                        <HomeIcon className="h-4 w-4" />
                        <span className="text-sm font-medium">View Website</span>
                      </a>
                    ) : (
                      <Link to="/" className="flex items-center w-full gap-2">
                        <HomeIcon className="h-4 w-4" />
                        <span className="text-sm font-medium">View Website</span>
                      </Link>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer focus:bg-muted py-2 px-3 rounded-md">
                    <Link to="/admin/settings" className="flex items-center w-full gap-2">
                      <Settings className="h-4 w-4" />
                      <span className="text-sm font-medium">Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1" />
                  <DropdownMenuItem 
                    onClick={handleSignOut}
                    className="cursor-pointer focus:bg-slate-100 text-slate-700 focus:text-slate-900 font-medium py-2 px-3 rounded-md flex items-center gap-2"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="text-sm">Log out</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 p-6 lg:p-10">
            <div className="max-w-6xl mx-auto">
              <div className="mb-8">
                {location.pathname !== "/admin" && location.pathname !== "/" && (
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="p-0 h-auto text-primary mb-4 flex items-center gap-1 hover:no-underline font-semibold"
                    onClick={() => navigate(location.pathname.startsWith("/admin") ? "/admin" : "/")}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Back to Dashboard
                  </Button>
                )}
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
                {subtitle && <p className="text-lg text-slate-500 mt-2 font-medium">{subtitle}</p>}
              </div>
              
              <div className="animate-fade-in">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};
