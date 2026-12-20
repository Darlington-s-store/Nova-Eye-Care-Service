import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 60000, // 60s timeout — allows headroom for Neon database cold starts and external APIs
  // SEC-02: send the HttpOnly session cookie (and the CSRF cookie) on every request.
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Render cookies belong to the API origin. Keep only the CSRF header in memory.
let csrfHeader: string | null = null;

// Read a non-HttpOnly cookie (used for the CSRF double-submit token).
const getCookie = (name: string): string | null => {
  const match = document.cookie.match(
    new RegExp('(?:^|; )' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '=([^;]*)')
  );
  return match ? decodeURIComponent(match[1]) : null;
};

// Helper to convert snake_case to camelCase
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const toCamel = (obj: any): any => {
  if (Array.isArray(obj)) return obj.map(toCamel);
  if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((acc, key) => {
      const camelKey = key.replace(/([-_][a-z])/g, (group) =>
        group.toUpperCase().replace('-', '').replace('_', '')
      );
      acc[camelKey] = toCamel(obj[key]);
      return acc;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }, {} as any);
  }
  return obj;
};

// Attach the CSRF double-submit token for cookie-authenticated writes.
// SEC-02/S-01: the session itself is the HttpOnly `nova_session` cookie and is NOT
// readable by JavaScript. The previous interim `nova_auth_token` sessionStorage
// Bearer fallback has been removed so no reusable credential is exposed to JS.
api.interceptors.request.use((config) => {
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const csrf = csrfHeader || getCookie('nova_csrf');
    if (csrf) config.headers['X-CSRF-Token'] = csrf;
  }
  return config;
});

// Add interceptor for response conversion and error normalization
api.interceptors.response.use(
  (response) => {
    const csrf = response.headers['x-csrf-token'];
    if (typeof csrf === 'string' && csrf) csrfHeader = csrf;
    else if (response.config.url === '/auth/logout' || response.config.url === '/auth/session') {
      csrfHeader = null;
    }
    if (response.data) {
      response.data = toCamel(response.data);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 429) {
      const retryAfter = error.response.data?.retryAfterSeconds || error.response.headers?.['retry-after'];
      if (retryAfter) {
        error.message = `Rate limit reached. Please wait ${retryAfter} seconds before trying again.`;
      }
    }
    return Promise.reject(error);
  }
);

// Web Storage keys used by the transient auth flows. Only opaque, short-lived
// server-side references are stored here — never a password, profile, clinical
// history, OTP code or password-reset authorization (SEC-01).
export const AUTH_STORAGE_KEYS = {
  signupDraftRef: 'signup_draft_ref',
  resetRef: 'reset_ref',
} as const;

// Keys written by older releases. They are removed without ever being read or
// logged, so any values left behind by a previous build are cleared on upgrade.
// `reset_token` is included because earlier builds handed the password-reset
// authorization to the browser; it now lives only in an HttpOnly cookie (SEC-01).
const LEGACY_AUTH_STORAGE_KEYS = ['signup_data', 'signup_otp_token', 'reset_otp', 'reset_token'];

export const purgeLegacyAuthStorage = () => {
  LEGACY_AUTH_STORAGE_KEYS.forEach((key) => sessionStorage.removeItem(key));
};

export const clearAuthFlowStorage = () => {
  [...LEGACY_AUTH_STORAGE_KEYS, ...Object.values(AUTH_STORAGE_KEYS)].forEach((key) =>
    sessionStorage.removeItem(key)
  );
};

// Ensure legacy sensitive keys are purged as soon as the app boots.
purgeLegacyAuthStorage();

// SEC-02/S-01: the backend issues the session as an HttpOnly cookie. There is no
// JavaScript-readable credential — the `withCredentials` Axios client carries the
// cookie automatically and the CSRF cookie is echoed on writes. The former
// `sessionStorage` Bearer fallback was removed as part of the completed migration.

export interface AuthResponse {
  token: string;
  user: User;
  // SEC-02: present when the account has MFA enabled — the password step is not
  // enough, the caller must complete the second factor via auth.mfaVerify().
  mfaRequired?: boolean;
  mfaToken?: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: 'patient' | 'admin' | 'super_admin';
  mfaEnabled?: boolean;
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  registrationCompleted?: boolean;
  nationality?: string;
  gender?: string;
  dateOfBirth?: string;
  address?: string;
  bloodGroup?: string;
  region?: string;
  medicalHistory?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  createdAt: string;
}

export interface MedicalHistory {
  ocularHistory: string;
  systemicConditions: string;
  currentMedications: string;
  familyEyeHistory: string;
  allergies: string;
}

export interface AdminStats {
  summary: {
    totalAppointments: number;
    pendingAppointments: number;
    todayAppointments: number;
    pendingReviews: number;
    totalUsers: number;
  };
  recentAppointments: {
    id: string;
    fullName: string;
    service: string;
    appointmentDate: string;
    appointmentTime: string;
    status: string;
  }[];
  statusStats?: { status: string; count: number }[];
  bookingTrends?: { period: string; count: number }[];
  serviceStats?: { service: string; count: number }[];
  revenueTrends?: { period: string; revenue: number }[];
  genderStats?: { label: string; count: number }[];
}

export interface Review {
  id: string;
  userId: string | null;
  authorName: string;
  rating: number;
  content: string;
  approved: boolean;
  createdAt: string;
}

export interface Appointment {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  service: string;
  appointmentDate: string;
  appointmentTime: string;
  appointmentType?: "in_person" | "virtual";
  doctorName?: string | null;
  notes: string | null;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  userId: string | null;
  createdAt: string;
}

export interface Screening {
  id: string;
  patientId: string;
  patientName: string;
  vaRightEye: string;
  vaLeftEye: string;
  iopRight: number;
  iopLeft: number;
  colourVisionResult: string;
  diagnosis: string;
  screeningDate: string;
  recommendedFollowup: string;
  isVisibleToPatient: boolean;
  createdAt: string;
}

export interface Service {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  fullDescription: string;
  imageUrl: string;
  displayOrder: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  body?: string; // Compatibility
  link?: string | null;
  type: string;
  isRead: boolean;
  read?: boolean; // Compatibility
  createdAt: string;
}

export interface KB {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  active: boolean;
  updatedAt: string;
}

export interface Prescription {
  id: string;
  doctorName: string;
  prescriptionDetails: string;
  issuedAt: string;
}

export interface Invoice {
  id: string;
  amount: number;
  status: string;
  description: string;
  createdAt: string;
}

export interface SMSLog {
  id: number;
  phone: string;
  message: string;
  status: 'sent' | 'failed';
  providerResponse: unknown;
  createdAt: string;
}

export interface SMSStats {
  total: number;
  sent: number;
  failed: number;
}

export interface ClinicSettings {
  id: string;
  clinicName: string;
  contactPhone: string;
  address: string;
  openingHours: string;
  socialFacebook?: string;
  socialInstagram?: string;
  socialTwitter?: string;
  announcementTitle?: string;
  announcementBody?: string;
  showAnnouncement?: boolean;
  maintenanceMode?: boolean;
  chatbotEnabled?: boolean;
  [key: string]: unknown;
}

export const apiService = {
  // Auth
  auth: {
    login: async (credentials: Record<string, unknown>): Promise<AuthResponse> => {
      const { data } = await api.post('/auth/login', credentials);
      return data;
    },
    register: async (userData: Record<string, unknown>): Promise<AuthResponse> => {
      const { data } = await api.post('/auth/register', userData);
      return data;
    },
    loginWithGoogle: async (idToken: string): Promise<AuthResponse> => {
      const { data } = await api.post('/auth/google', { idToken });
      return data;
    },
    logout: async () => {
      // SEC-02: revoke the session server-side and clear the HttpOnly cookie.
      // Awaitable so callers can reset local UI state only after the request settles.
      try {
        await api.post('/auth/logout');
      } catch {
        /* best-effort — the caller still clears local state */
      }
      clearAuthFlowStorage();
    },
    getSession: async (): Promise<User | null> => {
      const { data } = await api.get('/auth/session');
      return data;
    },
    getMe: async (): Promise<User> => {
      const { data } = await api.get('/auth/me');
      return data;
    },
    updatePassword: async (passwordData: Record<string, unknown>) => {
      const { data } = await api.post('/auth/update-password', passwordData);
      return data;
    },
    // SEC-02: complete the second factor after login returned { mfaRequired: true }.
    mfaVerify: async (payload: { mfaToken: string; code: string }): Promise<AuthResponse> => {
      const { data } = await api.post('/auth/mfa/verify', payload);
      return data;
    },
    // SEC-02: opt-in authenticator-app (TOTP) enrolment.
    mfaSetup: async (): Promise<{ secret: string; otpauthUrl: string; mfaEnabled: boolean }> => {
      const { data } = await api.post('/auth/mfa/setup');
      return data;
    },
    mfaEnable: async (code: string): Promise<{ enabled: boolean }> => {
      const { data } = await api.post('/auth/mfa/enable', { code });
      return data;
    },
    mfaDisable: async (code: string): Promise<{ enabled: boolean }> => {
      const { data } = await api.post('/auth/mfa/disable', { code });
      return data;
    },
    adminCreateUser: async (userData: Record<string, unknown>): Promise<void> => {
      await api.post('/auth/admin-create-user', userData);
    },
    adminResetPassword: async (resetData: { userId: string; newPassword: string }): Promise<void> => {
      await api.post('/auth/admin-reset-password', resetData);
    },
    getPendingAdmins: async (): Promise<{ email: string; createdAt: string }[]> => {
      const { data } = await api.get('/auth/pending-admins');
      return data;
    },
    addPendingAdmin: async (email: string): Promise<{ email: string; createdAt: string }> => {
      const { data } = await api.post('/auth/pending-admins', { email });
      return data;
    },
    removePendingAdmin: async (email: string): Promise<void> => {
      await api.delete(`/auth/pending-admins/${encodeURIComponent(email)}`);
    },
    getCaptcha: async (): Promise<{ question: string; captchaToken: string }> => {
      const { data } = await api.get('/auth/captcha');
      return data;
    },
    // Registration starts a short-lived server-side draft. The browser only ever
    // receives an opaque reference — never the password, profile or OTP (SEC-01).
    startRegistration: async (payload: Record<string, unknown>): Promise<{
      message: string;
      draftRef: string;
      sentViaEmail: boolean;
      sentViaSMS: boolean;
    }> => {
      const { data } = await api.post('/auth/send-otp', payload);
      return data;
    },
    resendOtp: async (draftRef: string): Promise<{
      message: string;
      draftRef: string;
    }> => {
      const { data } = await api.post('/auth/send-otp', { draftRef });
      return data;
    },
    getRegistrationDraft: async (ref: string): Promise<Record<string, string>> => {
      const { data } = await api.get(`/auth/registration-draft/${encodeURIComponent(ref)}`);
      return data;
    },
    sendResetOtp: async (payload: { identifier: string }): Promise<{
      message: string;
      resetRef: string;
      sentViaEmail: boolean;
      sentViaSMS: boolean;
    }> => {
      const { data } = await api.post('/auth/send-reset-otp', payload);
      return data;
    },
    verifyResetOtp: async (payload: { resetRef: string; otp: string }): Promise<{
      message: string;
      success: boolean;
    }> => {
      const { data } = await api.post('/auth/verify-reset-otp', payload);
      return data;
    },
    resetPassword: async (payload: { newPassword: string }): Promise<{
      message: string;
      success: boolean;
    }> => {
      const { data } = await api.post('/auth/reset-password', payload);
      return data;
    },
  },

  // User Profiles
  profiles: {
    getMe: async (): Promise<Profile> => {
      const { data } = await api.get('/profiles/me');
      return data;
    },
    getAll: async (params?: { role?: string }): Promise<Profile[]> => {
      const { data } = await api.get('/profiles', { params });
      return data;
    },
    getOne: async (id: string): Promise<Profile> => {
      const { data } = await api.get(`/profiles/${id}`);
      return data;
    },
    updateMe: async (profileData: Record<string, unknown>): Promise<Profile> => {
      const { data } = await api.put('/profiles/me', profileData);
      return data;
    },
    updateByAdmin: async (id: string, profileData: Record<string, unknown>): Promise<Profile> => {
      const { data } = await api.put(`/profiles/${id}`, profileData);
      return data;
    },
    delete: async (id: string): Promise<void> => {
      await api.delete(`/profiles/${id}`);
    },
  },

  // Clinic Settings
  settings: {
    get: async (): Promise<ClinicSettings> => {
      const { data } = await api.get('/settings');
      return data;
    },
    update: async (settingsData: Record<string, unknown>): Promise<Record<string, unknown>> => {
      const { data } = await api.put('/settings', settingsData);
      return data;
    },
  },

  // Notifications
  notifications: {
    getMine: async (): Promise<Notification[]> => {
      const { data } = await api.get('/notifications');
      return data;
    },
    getAdmin: async (): Promise<Notification[]> => {
      const { data } = await api.get('/notifications/admin');
      return data;
    },
    markAsRead: async (id: string): Promise<Notification> => {
      const { data } = await api.patch(`/notifications/${id}/read`);
      return data;
    },
    markAllAsRead: async (): Promise<void> => {
      await api.patch('/notifications/read-all');
    },
    create: async (notificationData: Record<string, unknown>): Promise<Notification> => {
      const { data } = await api.post('/notifications', notificationData);
      return data;
    },
    delete: async (id: string): Promise<void> => {
      await api.delete(`/notifications/${id}`);
    },
    clearAll: async (): Promise<void> => {
      await api.delete('/notifications/admin/clear-all');
    },
    registerDeviceToken: async (payload: { token: string; platform?: string; deviceName?: string }): Promise<{ success: boolean; message: string }> => {
      const { data } = await api.post('/notifications/device-token', payload);
      return data;
    },
    unregisterDeviceToken: async (payload: { token: string }): Promise<{ success: boolean; message: string }> => {
      const { data } = await api.delete('/notifications/device-token', { data: payload });
      return data;
    },
    sendTestPush: async (): Promise<{ success: boolean; message: string; results?: unknown }> => {
      const { data } = await api.post('/notifications/test-push');
      return data;
    },
  },

  // CMS
  cms: {
    getAll: async (): Promise<Record<string, unknown>[]> => {
      const { data } = await api.get('/cms');
      return data;
    },
    getSection: async (section: string): Promise<Record<string, unknown>> => {
      const { data } = await api.get(`/cms/${section}`);
      return data;
    },
    updateSection: async (section: string, contentJson: Record<string, unknown>): Promise<Record<string, unknown>> => {
      const { data } = await api.put(`/cms/${section}`, { contentJson });
      return data;
    },
  },

  // Chatbot
  chatbot: {
    getAllKnowledge: async (): Promise<KB[]> => {
      const { data } = await api.get('/chatbot/knowledge');
      return data;
    },
    upsertKnowledge: async (kbData: Record<string, unknown>): Promise<KB> => {
      const { data } = await api.post('/chatbot/knowledge', kbData);
      return data;
    },
    toggleKnowledge: async (id: string): Promise<void> => {
      await api.patch(`/chatbot/knowledge/${id}/toggle`);
    },
    deleteKnowledge: async (id: string): Promise<void> => {
      await api.delete(`/chatbot/knowledge/${id}`);
    },
  },

  // Appointments
  appointments: {
    getAll: async (): Promise<Appointment[]> => {
      const { data } = await api.get('/appointments');
      return data;
    },
    getAvailableSlots: async (date: string): Promise<string[]> => {
      const { data } = await api.get(`/appointments/available-slots?date=${date}`);
      return data;
    },
    create: async (appointmentData: Record<string, unknown>): Promise<Appointment> => {
      const { data } = await api.post('/appointments', appointmentData);
      return data;
    },
    updateStatus: async (id: string, status: string): Promise<Appointment> => {
      const { data } = await api.patch(`/appointments/${id}/status`, { status });
      return data;
    },
    update: async (id: string, appointmentData: Record<string, unknown>): Promise<Appointment> => {
      const { data } = await api.put(`/appointments/${id}`, appointmentData);
      return data;
    },
    delete: async (id: string): Promise<void> => {
      await api.delete(`/appointments/${id}`);
    },
  },

  // Medical History & Screenings
  medical: {
    getHistory: async (patientId?: string): Promise<unknown> => {
      const url = patientId ? `/medical/history/${patientId}` : '/medical/history';
      const { data } = await api.get(url);
      return data;
    },
    updateHistory: async (historyData: Record<string, unknown>, patientId?: string): Promise<unknown> => {
      const url = patientId ? `/medical/history/${patientId}` : '/medical/history';
      const { data } = await api.post(url, historyData);
      return data;
    },
    getScreenings: async (patientId?: string): Promise<Screening[]> => {
      const url = patientId ? `/medical/screenings?patientId=${patientId}` : '/medical/screenings';
      const { data } = await api.get(url);
      return data;
    },
    getAllScreenings: async (): Promise<Screening[]> => {
      const { data } = await api.get('/medical/screenings/all');
      return data;
    },
    createScreening: async (screeningData: Record<string, unknown>): Promise<Screening> => {
      const { data } = await api.post('/medical/screenings', screeningData);
      return data;
    },
    updateScreening: async (id: string, screeningData: Record<string, unknown>): Promise<Screening> => {
      const { data } = await api.put(`/medical/screenings/${id}`, screeningData);
      return data;
    },
  },

  // Dashboard Stats
  dashboard: {
    getAdminStats: async (): Promise<AdminStats> => {
      const { data } = await api.get('/dashboard/admin');
      return data;
    },
    getUserStats: async (): Promise<unknown> => {
      const { data } = await api.get('/dashboard/user');
      return data;
    },
  },

  // Clinical Services
  services: {
    getAll: async (): Promise<Service[]> => {
      const { data } = await api.get('/services');
      return data;
    },
    getAdminAll: async (): Promise<Service[]> => {
      const { data } = await api.get('/services/all');
      return data;
    },
    create: async (serviceData: Record<string, unknown>): Promise<Service> => {
      const { data } = await api.post('/services', serviceData);
      return data;
    },
    update: async (id: string, serviceData: Record<string, unknown>): Promise<Service> => {
      const { data } = await api.put(`/services/${id}`, serviceData);
      return data;
    },
    delete: async (id: string): Promise<void> => {
      await api.delete(`/services/${id}`);
    },
    reorder: async (orderData: { id: string; displayOrder: number }[]): Promise<void> => {
      await api.post('/services/reorder', { services: orderData });
    },
  },

  // Reviews
  reviews: {
    getApproved: async (): Promise<Review[]> => {
      const { data } = await api.get('/reviews/approved');
      return data;
    },
    getAll: async (): Promise<Review[]> => {
      const { data } = await api.get('/reviews');
      return data;
    },
    updateStatus: async (id: string, approved: boolean): Promise<unknown> => {
      const { data } = await api.put(`/reviews/${id}/status`, { approved });
      return data;
    },
    create: async (reviewData: Record<string, unknown>): Promise<unknown> => {
      const { data } = await api.post('/reviews', reviewData);
      return data;
    },
    approve: async (id: string): Promise<unknown> => {
      const { data } = await api.patch(`/reviews/${id}/approve`);
      return data;
    },
    unapprove: async (id: string): Promise<unknown> => {
      const { data } = await api.patch(`/reviews/${id}/unapprove`);
      return data;
    },
    delete: async (id: string): Promise<void> => {
      await api.delete(`/reviews/${id}`);
    },
  },

  // Prescriptions
  prescriptions: {
    mine: async (): Promise<Prescription[]> => {
      const { data } = await api.get('/prescriptions/mine');
      return data;
    },
    getByPatient: async (patientId: string): Promise<Prescription[]> => {
      const { data } = await api.get(`/prescriptions/patient/${patientId}`);
      return data;
    },
    create: async (pData: Record<string, unknown>): Promise<Prescription> => {
      const { data } = await api.post('/prescriptions', pData);
      return data;
    }
  },

  // Invoices
  invoices: {
    mine: async (): Promise<Invoice[]> => {
      const { data } = await api.get('/invoices/mine');
      return data;
    },
    getByPatient: async (patientId: string): Promise<Invoice[]> => {
      const { data } = await api.get(`/invoices/patient/${patientId}`);
      return data;
    },
    create: async (iData: Record<string, unknown>): Promise<Invoice> => {
      const { data } = await api.post('/invoices', iData);
      return data;
    }
  },

  // Medical History
  medicalHistory: {
    get: async (): Promise<MedicalHistory> => {
      const { data } = await api.get('/medical/history');
      return data;
    },
    update: async (historyData: Record<string, unknown>): Promise<MedicalHistory> => {
      const { data } = await api.post('/medical/history', historyData);
      return data;
    },
    getByPatient: async (patientId: string): Promise<MedicalHistory> => {
      const { data } = await api.get(`/medical/history/${patientId}`);
      return data;
    }
  },

  // User Management
  users: {
    getAll: async (params?: { role?: string }): Promise<User[]> => {
      const { data } = await api.get('/users', { params });
      return data;
    },
    delete: async (id: string): Promise<void> => {
      await api.delete(`/users/${id}`);
    }
  },

  // Media upload
  media: {
    upload: async (file: File): Promise<{ url: string }> => {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/media/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return data;
    }
  },
  
  // SMS Management
  sms: {
    getLogs: async (): Promise<SMSLog[]> => {
      const { data } = await api.get('/sms/logs');
      return data;
    },
    getStats: async (): Promise<SMSStats> => {
      const { data } = await api.get('/sms/stats');
      return data;
    },
    sendBulk: async (bulkData: { 
      message: string; 
      recipients: 'all' | 'registered' | 'pending_registration' | 'appointments' | string[] | string 
    }): Promise<{ message: string; details: Record<string, unknown> }> => {
      const { data } = await api.post('/sms/send-bulk', bulkData);
      return data;
    },
    deleteLog: async (id: number): Promise<{ message: string }> => {
      const { data } = await api.delete(`/sms/logs/${id}`);
      return data;
    },
    clearLogs: async (status?: 'all' | 'failed' | 'sent'): Promise<{ message: string }> => {
      const { data } = await api.delete('/sms/logs', { params: status ? { status } : {} });
      return data;
    }
  },

  // System Telemetry & Security Monitoring
  system: {
    getMetrics: async (): Promise<SystemMetrics> => {
      const { data } = await api.get('/system/metrics');
      return data;
    },
    getAuditLogs: async (params?: { 
      action?: string; 
      limit?: number; 
      userId?: string; 
      search?: string; 
      category?: string; 
    }): Promise<AuditLogItem[]> => {
      const { data } = await api.get('/system/audit-logs', { params });
      return data;
    },
    logActivity: async (action: string, details?: Record<string, unknown>): Promise<{ success: boolean }> => {
      const { data } = await api.post('/system/activity', { action, details });
      return data;
    },
    getLockedUsers: async (): Promise<LockedUserItem[]> => {
      const { data } = await api.get('/system/locked-users');
      return data;
    },
    unlockUser: async (params: { userId?: string; email?: string }): Promise<{ message: string; user?: Record<string, unknown> }> => {
      const { data } = await api.post('/system/unlock-user', params);
      return data;
    }
  }
};

export interface NotificationItem {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface SystemMetrics {
  timestamp: string;
  system: {
    uptimeSeconds: number;
    uptimeFormatted: string;
    nodeVersion: string;
    platform: string;
    cpus: number;
    memory: {
      rssMB: string;
      heapTotalMB: string;
      heapUsedMB: string;
      heapUtilizationPercent: string;
    };
  };
  database: {
    status: 'healthy' | 'degraded' | 'slow';
    latencyMs: number;
    provider: string;
    version: string;
    pool: {
      total: number;
      idle: number;
      waiting: number;
    };
  };
  providers: {
    database: {
      status: string;
      latencyMs: number;
      provider: string;
      version: string;
      pool: {
        total: number;
        idle: number;
        waiting: number;
      };
    };
    sms: {
      status: string;
      provider: string;
      senderId: string;
    };
    email: {
      status: string;
      provider: string;
    };
  };
  security: {
    lockedAccountsCount: number;
    failedLogins24h: number;
    totalUsers: number;
    totalAppointments: number;
    totalAuditLogs: number;
    alerts: Array<{ level: string; message: string }>;
  };
}

export interface AuditLogItem {
  id: number;
  userId: string | null;
  action: string;
  details: Record<string, unknown> | string | null;
  ip: string;
  createdAt: string;
  email?: string;
  fullName?: string;
  role?: string;
}

export interface LockedUserItem {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  failedAttempts: number;
  lockedUntil: string | null;
}

export default api;

