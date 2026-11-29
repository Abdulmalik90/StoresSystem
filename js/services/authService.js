/**
 * Authentication / current user.
 * ---------------------------------------------------------------
 * Google sign-in is handled by the BACKEND (Flask). The frontend only:
 *   1. asks who is signed in            → 🔌 GET  /api/me      (401 = not signed in)
 *   2. sends the user to Google sign-in → browser goes to CONFIG.AUTH_LOGIN_URL
 *   3. signs out                        → 🔌 POST /api/logout
 * The backend creates the Employee row on first Google sign-in with Role = NULL
 * ("pending") until an admin gives it the Cashier (or Admin) role.
 *
 * In mock mode the login screen offers demo accounts instead of Google.
 */
import { CONFIG } from '../config.js';
import { http } from '../api/httpClient.js';
import { setDemoSession, demoAccounts } from '../api/mockAdapter.js';
import { EmployeeModel, roleOf } from '../models/employee.js';

export const authService = {
  /** 🔌 GET /api/me → Employee (throws ApiError 401 when signed out). */
  async getCurrentUser() {
    const user = EmployeeModel.fromApi(await http.get('/me'));
    return { ...user, access: roleOf(user) }; // access: 'admin' | 'cashier' | 'pending'
  },

  /** Starts Google sign-in (real mode). */
  signInWithGoogle() {
    window.location.href = CONFIG.AUTH_LOGIN_URL;
  },

  /** 🔌 POST /api/logout, then reload to show the login screen. */
  async signOut() {
    try { await http.post('/logout', {}); } catch { /* already signed out */ }
    window.location.hash = '';
    window.location.reload();
  },

  /* ---------- mock mode only ---------- */
  demoAccounts: () => demoAccounts().map((row) => {
    const user = EmployeeModel.fromApi(row);
    return { ...user, access: roleOf(user) };
  }),

  demoSignIn(eid) {
    setDemoSession(eid);
    window.location.hash = '';
    window.location.reload();
  },
};
