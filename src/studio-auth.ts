/**
 * Studio Auth & Role Governance
 * Configures role resolution, admin elevation for founder@jussco.company,
 * and gated access requiring authentication to enter the studio.
 */

export const ADMIN_EMAIL = "founder@jussco.company";

export type UserRole = "admin" | "user" | "guest";

export interface StudioUser {
  id: string;
  email?: string | null;
  emailConfirmed?: boolean;
  role?: UserRole;
  displayName?: string | null;
}

export const GUEST_USER: StudioUser = {
  id: "guest-session",
  email: null,
  emailConfirmed: false,
  role: "guest",
  displayName: "Guest Designer",
};

/**
 * Checks whether an email matches the designated Founder Admin account.
 */
export function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

/**
 * Resolves user role based on email confirmation and founder status.
 */
export function resolveUserRole(user?: Partial<StudioUser> | null): UserRole {
  if (!user || user.role === "guest" || !user.email) {
    return "guest";
  }

  const isConfirmed = Boolean(user.emailConfirmed);
  if (isFounderEmail(user.email) && isConfirmed) {
    return "admin";
  }

  return "user";
}

export interface AuthGateResult {
  allowed: boolean;
  redirectTo?: string;
  reason?: string;
}

/**
 * Enforces authentication boundary for the studio application.
 * All four studio phases (Moodboard, Brief, Your App, Mockups) require an authenticated session.
 * Unauthenticated visitors and unconfirmed guest sessions are redirected to /auth.
 */
export function requireStudioAuth(user?: Partial<StudioUser> | null): AuthGateResult {
  if (!user || !user.email || user.role === "guest") {
    return {
      allowed: false,
      redirectTo: "/auth",
      reason: "Authentication required to enter studio workspace",
    };
  }

  return {
    allowed: true,
  };
}

export interface AuthValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

/**
 * Validates sign-up / sign-in email & password inputs.
 */
export function validateAuthCredentials(credentials: {
  email?: string;
  password?: string;
  isSignUp?: boolean;
}): AuthValidationResult {
  const errors: Record<string, string> = {};

  const email = (credentials.email || "").trim();
  const password = credentials.password || "";

  if (!email) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (credentials.isSignUp && password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export const SUPPORTED_OAUTH_PROVIDERS = [
  { id: "google", name: "Google", icon: "google" },
  { id: "apple", name: "Apple", icon: "apple" },
  { id: "lovable", name: "Lovable", icon: "lovable" },
] as const;
