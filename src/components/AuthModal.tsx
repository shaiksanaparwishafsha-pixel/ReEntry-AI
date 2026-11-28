import React, { useEffect, useState } from "react";
import { CheckCircle2, Cloud, LogOut, Mail, ShieldCheck, X } from "lucide-react";
import type { User } from "firebase/auth";
import {
  isFirebaseConfigured,
  resendVerificationEmail,
  signInWithEmail,
  signInWithGooglePopup,
  signOutWorkspace,
  signUpWithEmail,
} from "../firebase";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  initialError?: unknown | null;
  onClearInitialError?: () => void;
}

export interface FormattedAuthError {
  hint: string;
  code: string;
  message: string;
}

export function extractAuthErrorDetails(err: unknown): FormattedAuthError {
  const code =
    typeof err === "object" && err !== null && "code" in err && typeof (err as { code?: unknown }).code === "string"
      ? (err as { code: string }).code
      : "auth/unknown-error";
  const message =
    err instanceof Error
      ? err.message
      : typeof err === "object" &&
          err !== null &&
          "message" in err &&
          typeof (err as { message?: unknown }).message === "string"
        ? (err as { message: string }).message
        : String(err || "Unknown Firebase Authentication error.");

  let hint = "Authentication could not be completed. See the exact Firebase details below.";
  if (code === "auth/popup-closed-by-user") {
    hint = "Sign-in window was closed before completing. You can try again anytime.";
  } else if (code === "auth/unauthorized-domain") {
    hint =
      "This hostname is not yet listed in Firebase Console → Authentication → Settings → Authorized domains. Copy the hostname below and add it there.";
  } else if (code === "auth/operation-not-allowed") {
    hint =
      "This sign-in provider is not enabled yet in Firebase Console → Authentication → Sign-in method.";
  } else if (code === "auth/invalid-credential" || code === "auth/wrong-password") {
    hint = "Incorrect email or password. Please check your credentials and try again.";
  } else if (code === "auth/user-not-found") {
    hint = "No account found for this email. Switch to Create Account to sign up.";
  } else if (code === "auth/email-already-in-use") {
    hint = "An account with this email already exists. Switch to Sign In instead.";
  } else if (code === "auth/weak-password") {
    hint = "Please choose a password with at least 6 characters.";
  } else if (code === "auth/invalid-email") {
    hint = "Please enter a valid email address.";
  }

  return { hint, code, message };
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  user,
  initialError,
  onClearInitialError,
}) => {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [authError, setAuthError] = useState<FormattedAuthError | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialError) {
      setAuthError(extractAuthErrorDetails(initialError));
    }
  }, [initialError]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const clearErrors = () => {
    setAuthError(null);
    onClearInitialError?.();
  };

  const handleGoogle = async () => {
    clearErrors();
    setInfoMsg(null);
    setIsBusy(true);
    try {
      const result = await signInWithGooglePopup();
      if (result.redirected) {
        setInfoMsg("Redirecting to Google Sign-In...");
        return;
      }
      onClose();
    } catch (err) {
      setAuthError(extractAuthErrorDetails(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setAuthError({
        hint: "Please enter both your email address and password.",
        code: "auth/missing-fields",
        message: "Email and password are required.",
      });
      return;
    }

    setIsBusy(true);
    try {
      if (mode === "signin") {
        await signInWithEmail(email, password);
        onClose();
      } else {
        await signUpWithEmail(email, password);
        onClose();
      }
    } catch (err) {
      setAuthError(extractAuthErrorDetails(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleSignOut = async () => {
    setIsBusy(true);
    clearErrors();
    try {
      await signOutWorkspace();
      onClose();
    } catch (err) {
      setAuthError(extractAuthErrorDetails(err));
    } finally {
      setIsBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user) return;
    setIsBusy(true);
    clearErrors();
    try {
      await resendVerificationEmail(user);
      setInfoMsg("Verification email resent. After clicking the link, refresh or sign back in.");
    } catch (err) {
      setAuthError(extractAuthErrorDetails(err));
    } finally {
      setIsBusy(false);
    }
  };

  const renderErrorBox = (err: FormattedAuthError) => (
    <div
      role="alert"
      className="space-y-1.5 rounded-[10px] border border-[#DC2626]/25 bg-[#FEF2F2] p-3 text-xs leading-relaxed text-[#991B1B]"
    >
      <p className="font-semibold">{err.hint}</p>
      <div className="rounded-[6px] border border-[#DC2626]/15 bg-white/80 px-2.5 py-1.5 font-mono text-[11px] break-all text-[#7F1D1D]">
        <div>
          <span className="font-semibold">error.code:</span> {err.code}
        </div>
        <div>
          <span className="font-semibold">error.message:</span> {err.message}
        </div>
      </div>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4">
          <div>
            <div className="text-xs font-semibold text-[#1B4332]">Optional Cloud Workspace</div>
            <h2 id="auth-modal-title" className="mt-0.5 font-editorial text-2xl font-semibold text-[#1C1917]">
              {user ? "Workspace Account" : "Sign In to Save Progress"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Privacy Promise */}
        <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-3.5 text-xs leading-relaxed text-[#52525B]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B4332]" />
          <span>
            By default, ReEntry AI runs in <strong className="text-[#1C1917]">Guest Mode</strong>{" "}
            with zero data stored. Sign in to unlock ReEntry Coach or save Story Builder and Resume
            drafts across sessions.
          </span>
        </div>

        {!isFirebaseConfigured ? (
          <div className="mt-5 space-y-3 rounded-[10px] border border-[#B45309]/25 bg-[#FFFBEB] p-4 text-xs text-[#92400E]">
            <p className="font-semibold">Running in Guest Mode</p>
            <p>
              Firebase environment configuration is not active right now, so your drafts stay in
              your local browser session only.
            </p>
          </div>
        ) : user ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#52525B]">Signed in as</span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#166534]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{user.emailVerified ? "Cloud Save Active" : "Verification Needed"}</span>
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-[#1C1917]">
                {user.displayName || user.email}
              </p>
              {user.displayName && user.email && (
                <p className="text-xs text-[#52525B]">{user.email}</p>
              )}
            </div>

            {!user.emailVerified && (
              <div className="rounded-[10px] border border-[#B45309]/25 bg-[#FFFBEB] p-3.5 text-xs text-[#92400E]">
                <p>
                  Please verify your email address to enable encrypted Firestore workspace saves.
                  Check your inbox for the verification link.
                </p>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={isBusy}
                  className="mt-2 font-semibold underline hover:no-underline"
                >
                  Resend verification email
                </button>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-[10px] border border-[#16A34A]/25 bg-[#F0FDF4] p-3 text-xs text-[#166534]">
                {infoMsg}
              </div>
            )}

            {authError && renderErrorBox(authError)}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={isBusy}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#E5E2DC] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF8F5]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out to Guest Mode</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#122E22]"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>Done</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {/* Google Sign-In */}
            <button
              type="button"
              onClick={handleGoogle}
              disabled={isBusy}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-[10px] border border-[#E5E2DC] bg-white px-4 py-2.5 text-sm font-semibold text-[#1C1917] shadow-xs transition-colors hover:border-[#1B4332]/40 hover:bg-[#FAF8F5] disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#E5E2DC]" />
              <span className="mx-3 shrink-0 text-xs text-[#52525B]">or use email</span>
              <div className="flex-grow border-t border-[#E5E2DC]" />
            </div>

            {/* Email & Password Form */}
            <form onSubmit={handleEmailSubmit} className="space-y-3">
              <div className="flex rounded-[8px] border border-[#E5E2DC] bg-[#FAF8F5] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    clearErrors();
                    setInfoMsg(null);
                  }}
                  className={`flex-1 rounded-[6px] py-1.5 transition-colors ${
                    mode === "signin"
                      ? "bg-white text-[#1C1917] shadow-xs"
                      : "text-[#52525B] hover:text-[#1C1917]"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    clearErrors();
                    setInfoMsg(null);
                  }}
                  className={`flex-1 rounded-[6px] py-1.5 transition-colors ${
                    mode === "signup"
                      ? "bg-white text-[#1C1917] shadow-xs"
                      : "text-[#52525B] hover:text-[#1C1917]"
                  }`}
                >
                  Create Account
                </button>
              </div>

              <div className="space-y-1">
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#1C1917]">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="auth-password" className="block text-xs font-semibold text-[#1C1917]">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>

              {authError && renderErrorBox(authError)}

              {infoMsg && (
                <div className="rounded-[10px] border border-[#16A34A]/25 bg-[#F0FDF4] p-3 text-xs leading-relaxed text-[#166534]">
                  {infoMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#122E22] disabled:opacity-60"
              >
                <Mail className="h-4 w-4" />
                <span>
                  {isBusy
                    ? "Please wait..."
                    : mode === "signin"
                      ? "Sign In with Email"
                      : "Create Workspace Account"}
                </span>
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
