import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiService } from "@/lib/api";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import logo from "@/assets/logo.jpeg";

const AdminLogin = () => {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  // SEC-02: non-empty once the password step succeeded on an MFA-protected account.
  const [mfaToken, setMfaToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");

  useEffect(() => {
    const check = async () => {
      // SEC-02: the session is cookie-based, so probe /auth/me directly.
      try {
        const user = await apiService.auth.getMe();
        if (user && (user.role === "admin" || user.role === "super_admin")) {
          navigate("/admin", { replace: true });
        }
      } catch {
        // Token might be invalid, just stay on login
      }
    };
    check();
  }, [navigate]);

  const onSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      return toast.error("Please enter both email and password.");
    }
    setLoading(true);
    try {
      const data = await apiService.auth.login(form);

      // SEC-02: a correct password on an MFA-protected account only yields a
      // short-lived challenge — collect the authenticator code next.
      if (data.mfaRequired && data.mfaToken) {
        setMfaToken(data.mfaToken);
        setMfaCode("");
        toast.info("Enter the 6-digit code from your authenticator app.");
        return;
      }

      if (data.user.role !== "admin" && data.user.role !== "super_admin") {
        apiService.auth.logout();
        toast.error("This account does not have admin access.");
        return;
      }
      await refresh();
      toast.success(data.user.role === "super_admin" ? "Welcome, Super Admin" : "Welcome, Admin");
      window.location.href = "/admin";
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || (err as Error).message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const onVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCode.trim()) {
      return toast.error("Enter the code from your authenticator app.");
    }
    setLoading(true);
    try {
      const data = await apiService.auth.mfaVerify({ mfaToken, code: mfaCode.trim() });
      if (data.user.role !== "admin" && data.user.role !== "super_admin") {
        apiService.auth.logout();
        toast.error("This account does not have admin access.");
        return;
      }
      await refresh();
      toast.success("Identity verified. Welcome back.");
      window.location.href = "/admin";
    } catch (err) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#160d1c] font-sans">
      {/* Ambient background */}
      <div
        className="absolute inset-0 bg-gradient-to-b from-[#4a2144] via-[#2e1533] to-[#120a18]"
        aria-hidden
      />
      {/* Decorative mountain silhouette */}
      <div
        className="absolute inset-x-0 bottom-0 h-1/3 bg-[#0c0714]/80"
        style={{
          clipPath: "polygon(0% 100%, 0% 55%, 18% 30%, 34% 62%, 52% 22%, 70% 58%, 86% 34%, 100% 66%, 100% 100%)",
        }}
        aria-hidden
      />

      <div className="relative z-10 flex min-h-screen items-center justify-center p-5 sm:p-8">
        <div className="w-full max-w-[420px] rounded-3xl border border-white/25 bg-white/10 p-8 shadow-xl backdrop-blur-2xl sm:p-10">
          <div className="mb-6 flex justify-center">
            <div className="rounded-xl bg-white px-6 py-3">
              <img src={logo} alt="NOVA Eye Care" className="h-8 w-auto object-contain" />
            </div>
          </div>

          <h1 className="text-center text-3xl font-semibold tracking-tight text-white">
            {mfaToken ? "Verification" : "Welcome"}
          </h1>
          <p className="mt-2 text-center text-xs font-medium text-white/70">
            {mfaToken
              ? "Enter the code from your authenticator app"
              : "Sign in to the NOVA Eye Care admin console"}
          </p>

          {mfaToken ? (
            <form onSubmit={onVerifyMfa} className="mt-8 space-y-4">
              <label className="sr-only" htmlFor="admin-mfa">
                Authenticator code
              </label>
              <input
                id="admin-mfa"
                type="text"
                required
                autoFocus
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="6-digit code"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                className="h-14 w-full rounded-full border border-white/25 bg-white/15 px-6 text-center text-lg font-semibold tracking-[0.4em] text-white placeholder:text-sm placeholder:tracking-normal placeholder:text-white/70 outline-none transition focus:border-white/50 focus:bg-white/20"
              />
              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#7f2b4d] text-sm font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#6d2440] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Verifying…
                  </>
                ) : (
                  "Verify"
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMfaToken("");
                  setMfaCode("");
                }}
                className="w-full text-center text-xs font-medium text-white/70 transition-colors hover:text-white"
              >
                Back to sign in
              </button>
            </form>
          ) : (
          <form onSubmit={onSignIn} className="mt-8 space-y-4">
            <label className="sr-only" htmlFor="admin-email">
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="h-12 w-full rounded-full border border-white/25 bg-white/15 px-6 text-sm font-medium text-white placeholder:text-white/70 outline-none transition focus:border-white/50 focus:bg-white/20"
            />

            <label className="sr-only" htmlFor="admin-pw">
              Password
            </label>
            <div className="relative">
              <input
                id="admin-pw"
                type={show ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="h-12 w-full rounded-full border border-white/25 bg-white/15 pl-6 pr-14 text-sm font-medium text-white placeholder:text-white/70 outline-none transition focus:border-white/50 focus:bg-white/20"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-5 top-1/2 -translate-y-1/2 text-white/70 transition-colors hover:text-white focus:outline-none"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#7f2b4d] text-sm font-bold uppercase tracking-[0.18em] text-white transition-colors hover:bg-[#6d2440] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Logging in…
                </>
              ) : (
                "Login"
              )}
            </button>
          </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
