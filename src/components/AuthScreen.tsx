import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  clearPendingDraft,
  loadPendingDraft,
  useAuth,
} from '../context/AuthContext';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';
import {
  createUserProfile,
  validateMobileInput,
  validateUsernameInput,
} from '../lib/firestoreService';
import { VALIDATION } from '../lib/types';
import { BrandLogo } from './BrandLogo';

const BACKDROP_SRC = '/src/assets/images/auth_backdrop_vault_1796473325211.jpg';

type AuthTab = 'register' | 'login';

function mapFirebaseAuthError(error: unknown): { message: string; showProviderHint?: boolean } {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return {
        message:
          'Email/Password sign-in is not yet enabled in your Firebase project console. Use "Continue with Google" below immediately, or enable Email/Password in Firebase Authentication settings.',
        showProviderHint: true,
      };
    case 'auth/email-already-in-use':
      return { message: 'An account with this email already exists. Switch to the Login tab to sign in.' };
    case 'auth/invalid-email':
      return { message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return { message: 'Password must be at least 6 characters long.' };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { message: 'Incorrect email or password. Double-check your credentials and try again.' };
    case 'auth/too-many-requests':
      return { message: 'Too many attempts. Please wait a moment before trying again.' };
    case 'auth/popup-closed-by-user':
      return { message: 'Google sign-in popup was closed before completing.' };
    case 'auth/popup-blocked':
      return { message: 'Popup was blocked by your browser. Please allow popups for this site and retry.' };
    default:
      return {
        message: error instanceof Error ? error.message : 'Authentication failed. Please try again.',
      };
  }
}

export function AuthScreen() {
  const {
    user,
    profile,
    profileLoading,
    signInWithGoogle,
    registerWithEmail,
    loginWithEmail,
    resendVerificationEmail,
    reloadCurrentUser,
    sendPasswordReset,
    logout,
  } = useAuth();

  const [tab, setTab] = useState<AuthTab>('register');
  const [backdropFailed, setBackdropFailed] = useState(false);

  // Registration & Login fields
  const [username, setUsername] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referredByCode, setReferredByCode] = useState('');
  const [showInviteInput, setShowInviteInput] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  // Forgot password inline mode
  const [resetMode, setResetMode] = useState(false);

  // Status feedback
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showProviderHint, setShowProviderHint] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Pre-fill profile completion step when a verified user has no Firestore profile yet
  useEffect(() => {
    if (user && user.emailVerified && !profile && !profileLoading) {
      const draft = loadPendingDraft();
      if (draft) {
        setUsername(draft.username);
        setMobile(draft.mobile);
        setReferredByCode(draft.referredByCode);
        setAcceptedTerms(true);
      } else if (user.displayName && !username) {
        const sanitized = user.displayName
          .replace(/[^a-zA-Z0-9_ .'-]/g, '')
          .trim()
          .slice(0, VALIDATION.USERNAME_MAX);
        if (sanitized.length >= 2) {
          setUsername(sanitized);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, profile, profileLoading]);

  const clearFeedback = () => {
    setErrorMsg(null);
    setShowProviderHint(false);
    setInfoMsg(null);
  };

  const handleSwitchTab = (next: AuthTab) => {
    setTab(next);
    setResetMode(false);
    clearFeedback();
  };

  const handleGoogleSignIn = async () => {
    clearFeedback();
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setShowProviderHint(Boolean(mapped.showProviderHint));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const uErr = validateUsernameInput(username);
    if (uErr) {
      setErrorMsg(uErr);
      return;
    }
    const mErr = validateMobileInput(mobile);
    if (mErr) {
      setErrorMsg(mErr);
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address for account verification.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    const cleanRef = referredByCode.trim().toUpperCase();
    if (cleanRef && (cleanRef.length < VALIDATION.INVITE_CODE_MIN || !VALIDATION.INVITE_CODE_PATTERN.test(cleanRef))) {
      setErrorMsg('Optional invite code must be 6–16 uppercase letters and numbers.');
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms and Conditions and DEMO safety notice to continue.');
      return;
    }

    setSubmitting(true);
    try {
      await registerWithEmail(email, password, {
        username: username.trim(),
        mobile: mobile.trim(),
        referredByCode: cleanRef,
      });
      setInfoMsg('Account created. Check your inbox to verify your email address before opening the dashboard.');
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setShowProviderHint(Boolean(mapped.showProviderHint));
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearFeedback();

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter your account email address.');
      return;
    }

    if (resetMode) {
      setSubmitting(true);
      try {
        await sendPasswordReset(email);
        setInfoMsg('If an account exists for that email, a password reset link has been sent.');
      } catch (err) {
        const mapped = mapFirebaseAuthError(err);
        setErrorMsg(mapped.message);
        setShowProviderHint(Boolean(mapped.showProviderHint));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setShowProviderHint(Boolean(mapped.showProviderHint));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    clearFeedback();

    const uErr = validateUsernameInput(username);
    if (uErr) {
      setErrorMsg(uErr);
      return;
    }
    const mErr = validateMobileInput(mobile);
    if (mErr) {
      setErrorMsg(mErr);
      return;
    }
    if (!acceptedTerms) {
      setErrorMsg('Please accept the Terms and Conditions and DEMO safety notice to create your profile.');
      return;
    }

    setSubmitting(true);
    try {
      await createUserProfile({
        uid: user.uid,
        email: user.email,
        username,
        mobile,
        referredByCode,
      });
      clearPendingDraft();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save your profile.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerification = async () => {
    clearFeedback();
    setSubmitting(true);
    try {
      const verified = await reloadCurrentUser();
      if (!verified) {
        setInfoMsg('Your email is still pending verification. Click the link in your inbox, then tap refresh again.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not refresh verification status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    clearFeedback();
    setSubmitting(true);
    try {
      await resendVerificationEmail();
      setInfoMsg('Verification email resent. Please also check your spam or junk folder.');
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Determine which right-panel state to display
  const needsEmailVerification = Boolean(user && !user.emailVerified);
  const needsProfileCompletion = Boolean(user && user.emailVerified && !profile && !profileLoading);

  const consoleAuthUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`;

  return (
    <div className="min-h-screen bg-[#071224] text-slate-100 grid lg:grid-cols-12 relative overflow-x-hidden">
      {/* Subtle ambient glow layers matching Navy + Gold + Cyan design */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 lg:hidden bg-[radial-gradient(ellipse_at_top,_rgba(34,211,238,0.12),_transparent_52%),radial-gradient(ellipse_at_bottom_right,_rgba(212,168,67,0.12),_transparent_55%)]"
      />

      {/* Desktop Left Showcase Split */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative flex-col justify-between p-12 xl:p-16 overflow-hidden border-r border-[#d4a843]/15">
        {!backdropFailed ? (
          <img
            src={BACKDROP_SRC}
            alt="Architectural dark navy vault backdrop"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0a1b36] via-[#071224] to-[#040a15]" />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#050d1b]/95 via-[#071224]/65 to-[#071224]/50"
        />

        {/* Top Brand Row */}
        <div className="relative z-10 flex items-center gap-3.5">
          <BrandLogo size="md" />
          <span className="text-xl font-bold tracking-tight text-white">Sajid Trading</span>
        </div>

        {/* Center Editorial Value Statement */}
        <div className="relative z-10 max-w-xl space-y-6 my-auto">
          <p className="text-sm font-medium text-cyan-300 tracking-wide">
            Member Account Portal · Sandbox Mode
          </p>
          <h1
            className="text-4xl xl:text-5xl font-bold text-white leading-[1.12] tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            Secure member accounts with a transparent demo ledger
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-lg">
            Sign in with Firebase Authentication to manage your isolated Firestore profile, track
            labeled DEMO balances, inspect transaction records, and test admin-reviewed workflows.
          </p>

          <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-6">
            <div>
              <p className="text-sm font-semibold text-[#f0cf72]">Firebase Auth</p>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Separate verified accounts with Google &amp; Email/Password support.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-cyan-300">Private Profiles</p>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Hardened Firestore rules isolate email, mobile, and wallet records.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#f0cf72]">DEMO Safeguards</p>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                Zero real-money payments or profit promises until licensed.
              </p>
            </div>
          </div>
        </div>

        {/* Quiet Compliance Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-400 border-t border-white/10 pt-5">
          <span>All financial values are labeled DEMO until an authorized provider is connected.</span>
          <span className="text-slate-300 shrink-0 ml-4">Sajid Trading</span>
        </div>
      </aside>

      {/* Right Interactive Auth Panel (Full screen on mobile) */}
      <main className="lg:col-span-6 xl:col-span-5 relative z-10 flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-12 xl:px-14">
        <div className="w-full max-w-md mx-auto">
          {/* Circular Company Logo & Title */}
          <div className="flex flex-col items-center text-center mb-7">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-1.5 rounded-full border border-cyan-400/35"
              />
              <BrandLogo size="lg" />
            </div>
            <h2 className="mt-4 text-2xl font-bold tracking-tight text-white">
              Sajid Trading
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              {needsEmailVerification
                ? 'Verify your email address to activate your account'
                : needsProfileCompletion
                  ? 'Complete your member profile to open the dashboard'
                  : tab === 'register'
                    ? 'Create your secure member account'
                    : 'Sign in to access your demo dashboard'}
            </p>
          </div>

          {/* Auth Card Container */}
          <div className="rounded-3xl bg-[#0b1a32]/90 border border-[#d4a843]/25 p-6 sm:p-7 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)]">
            {/* Case 1: Email verification pending */}
            {needsEmailVerification ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-cyan-400/10 border border-cyan-400/25">
                  <Mail className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
                  <div className="text-sm text-slate-200 leading-relaxed">
                    We sent a verification link to{' '}
                    <span className="font-semibold text-white">{user?.email}</span>. Click that
                    link so Firestore security rules can verify your identity.
                  </div>
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {infoMsg && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-300" />
                    <span>{infoMsg}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCheckVerification}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#d4a843] via-[#f2d27a] to-[#c4922a] text-[#071224] font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  I&apos;ve Verified — Continue
                </button>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleResendVerification}
                    className="min-h-[44px] rounded-xl border border-cyan-400/30 bg-[#0f2342] text-cyan-200 text-xs font-semibold hover:bg-[#152f57] transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    Resend Email
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="min-h-[44px] rounded-xl border border-white/15 bg-white/5 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            ) : needsProfileCompletion ? (
              /* Case 2: Verified user creating Firestore profile */
              <form onSubmit={handleCompleteProfile} className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-300 pb-3 border-b border-white/10">
                  <span className="truncate max-w-[230px]">Signed in as {user?.email}</span>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="text-cyan-300 hover:text-cyan-200 font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Switch account
                  </button>
                </div>

                <div>
                  <label htmlFor="complete-username" className="block text-xs font-medium text-slate-200 mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="complete-username"
                      type="text"
                      required
                      maxLength={VALIDATION.USERNAME_MAX}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter your username"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="complete-mobile" className="block text-xs font-medium text-slate-200 mb-1.5">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="complete-mobile"
                      type="tel"
                      required
                      maxLength={VALIDATION.MOBILE_MAX}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+92 300 1234567"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="complete-invite" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Sponsor Invite Code (optional)
                  </label>
                  <div className="relative">
                    <Users className="w-4 h-4 text-[#f0cf72]/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="complete-invite"
                      type="text"
                      maxLength={VALIDATION.INVITE_CODE_MAX}
                      value={referredByCode}
                      onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
                      placeholder="e.g. CR4A9B12"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white uppercase placeholder:normal-case placeholder:text-slate-400 focus:border-[#d4a843] focus:ring-2 focus:ring-[#d4a843]/20 outline-none transition-colors tabular-nums-mono"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-3 py-1.5 cursor-pointer select-none min-h-[44px]">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={acceptedTerms}
                    onClick={() => setAcceptedTerms((v) => !v)}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      acceptedTerms
                        ? 'bg-[#d4a843] border-[#d4a843] text-[#071224]'
                        : 'bg-[#071429] border-white/25 text-transparent hover:border-cyan-400'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </button>
                  <span className="text-xs text-slate-300 leading-relaxed">
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={() => setShowTermsModal(true)}
                      className="text-cyan-300 hover:underline font-medium cursor-pointer"
                    >
                      Terms &amp; Conditions
                    </button>{' '}
                    and acknowledge all balances are labeled DEMO.
                  </span>
                </label>

                {errorMsg && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#d4a843] via-[#f2d27a] to-[#c4922a] text-[#071224] font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_10px_28px_-10px_rgba(212,168,67,0.75)] hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Profile &amp; Open Dashboard
                </button>
              </form>
            ) : (
              /* Case 3: Standard Login / Register Tabs */
              <>
                {/* Login / Register Segmented Tabs */}
                <div
                  role="tablist"
                  aria-label="Account authentication mode"
                  className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#071224] border border-white/10 mb-6"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'login'}
                    onClick={() => handleSwitchTab('login')}
                    className={`min-h-[42px] rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      tab === 'login'
                        ? 'bg-gradient-to-r from-[#d4a843]/25 to-cyan-400/15 text-[#f2d27a] border border-[#d4a843]/50 shadow-sm'
                        : 'text-slate-300 hover:text-white border border-transparent'
                    }`}
                  >
                    Login
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'register'}
                    onClick={() => handleSwitchTab('register')}
                    className={`min-h-[42px] rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      tab === 'register'
                        ? 'bg-gradient-to-r from-[#d4a843]/25 to-cyan-400/15 text-[#f2d27a] border border-[#d4a843]/50 shadow-sm'
                        : 'text-slate-300 hover:text-white border border-transparent'
                    }`}
                  >
                    Register
                  </button>
                </div>

                {tab === 'register' ? (
                  <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
                    {/* Username */}
                    <div>
                      <label htmlFor="reg-username" className="block text-xs font-medium text-slate-200 mb-1.5">
                        Username
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-username"
                          type="text"
                          autoComplete="username"
                          maxLength={VALIDATION.USERNAME_MAX}
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder="Enter username"
                          className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    {/* Mobile number */}
                    <div>
                      <label htmlFor="reg-mobile" className="block text-xs font-medium text-slate-200 mb-1.5">
                        Mobile Number
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-mobile"
                          type="tel"
                          autoComplete="tel"
                          maxLength={VALIDATION.MOBILE_MAX}
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="+92 300 1234567"
                          className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    {/* Email for verified Firebase Auth */}
                    <div>
                      <label htmlFor="reg-email" className="block text-xs font-medium text-slate-200 mb-1.5">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-email"
                          type="email"
                          autoComplete="email"
                          maxLength={VALIDATION.EMAIL_MAX}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    {/* Password with Show/Hide icon */}
                    <div>
                      <label htmlFor="reg-password" className="block text-xs font-medium text-slate-200 mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="reg-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="At least 6 characters"
                          className="w-full min-h-[46px] pl-10 pr-12 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="w-11 h-11 absolute right-0.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Optional invite code toggle */}
                    {showInviteInput ? (
                      <div>
                        <label htmlFor="reg-invite" className="block text-xs font-medium text-slate-300 mb-1.5">
                          Sponsor Invite Code (optional)
                        </label>
                        <div className="relative">
                          <Users className="w-4 h-4 text-[#f0cf72]/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="reg-invite"
                            type="text"
                            maxLength={VALIDATION.INVITE_CODE_MAX}
                            value={referredByCode}
                            onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
                            placeholder="e.g. CR4A9B12"
                            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white uppercase placeholder:normal-case placeholder:text-slate-400 focus:border-[#d4a843] outline-none tabular-nums-mono"
                          />
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setShowInviteInput(true)}
                        className="text-xs text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
                      >
                        + Have a team invite code? (optional)
                      </button>
                    )}

                    {/* Terms and Conditions Checkbox */}
                    <div className="flex items-start gap-3 pt-1 min-h-[44px]">
                      <button
                        type="button"
                        id="terms-checkbox"
                        role="checkbox"
                        aria-checked={acceptedTerms}
                        onClick={() => setAcceptedTerms((v) => !v)}
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          acceptedTerms
                            ? 'bg-[#d4a843] border-[#d4a843] text-[#071224]'
                            : 'bg-[#071429] border-white/25 text-transparent hover:border-cyan-400'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </button>
                      <label htmlFor="terms-checkbox" className="text-xs text-slate-300 leading-relaxed cursor-pointer">
                        I accept the{' '}
                        <button
                          type="button"
                          onClick={() => setShowTermsModal(true)}
                          className="text-[#f0cf72] hover:underline font-medium cursor-pointer"
                        >
                          Terms and Conditions
                        </button>{' '}
                        and understand all wallet balances are DEMO only.
                      </label>
                    </div>

                    {errorMsg && (
                      <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-100 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                          <span>{errorMsg}</span>
                        </div>
                        {showProviderHint && (
                          <a
                            href={consoleAuthUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-medium pl-6"
                          >
                            Open Firebase Auth Providers
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {infoMsg && (
                      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-300" />
                        <span>{infoMsg}</span>
                      </div>
                    )}

                    {/* Golden Create Account Button */}
                    <button
                      type="submit"
                      disabled={submitting || googleBusy}
                      className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#d4a843] via-[#f2d27a] to-[#c4922a] text-[#071224] font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_12px_30px_-10px_rgba(212,168,67,0.8)] hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      Create Account
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
                    <div>
                      <label htmlFor="login-email" className="block text-xs font-medium text-slate-200 mb-1.5">
                        Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          maxLength={VALIDATION.EMAIL_MAX}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    {!resetMode && (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="login-password" className="text-xs font-medium text-slate-200">
                            Password
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setResetMode(true);
                              clearFeedback();
                            }}
                            className="text-xs text-cyan-300 hover:text-cyan-200 font-medium cursor-pointer"
                          >
                            Forgot password?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-cyan-300/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="login-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            className="w-full min-h-[46px] pl-10 pr-12 rounded-xl bg-[#071429] border border-white/15 text-sm text-white placeholder:text-slate-400 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 outline-none transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="w-11 h-11 absolute right-0.5 top-1/2 -translate-y-1/2 flex items-center justify-center text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    )}

                    {resetMode && (
                      <div className="flex items-center justify-between text-xs text-slate-300">
                        <span>We&apos;ll send a reset link to your registered email.</span>
                        <button
                          type="button"
                          onClick={() => {
                            setResetMode(false);
                            clearFeedback();
                          }}
                          className="text-cyan-300 hover:underline font-medium shrink-0 ml-2 cursor-pointer"
                        >
                          Back to login
                        </button>
                      </div>
                    )}

                    {errorMsg && (
                      <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-100 space-y-2">
                        <div className="flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
                          <span>{errorMsg}</span>
                        </div>
                        {showProviderHint && (
                          <a
                            href={consoleAuthUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-cyan-300 hover:underline font-medium pl-6"
                          >
                            Open Firebase Auth Providers
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {infoMsg && (
                      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-200">
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-300" />
                        <span>{infoMsg}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || googleBusy}
                      className="w-full min-h-[48px] rounded-xl bg-gradient-to-r from-[#d4a843] via-[#f2d27a] to-[#c4922a] text-[#071224] font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_12px_30px_-10px_rgba(212,168,67,0.8)] hover:brightness-105 active:scale-[0.99] transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      {resetMode ? 'Send Reset Link' : 'Sign In'}
                    </button>
                  </form>
                )}

                {/* Hairline divider + Instant verified Google Sign-In */}
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/12" />
                  <span className="text-[11px] text-slate-400 whitespace-nowrap">or instant verified access</span>
                  <div className="h-px flex-1 bg-white/12" />
                </div>

                <button
                  type="button"
                  disabled={googleBusy || submitting}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[46px] px-4 rounded-xl bg-[#071429] hover:bg-[#102446] border border-cyan-400/30 text-white text-sm font-medium flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {googleBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin text-cyan-300" />
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 5.04c1.94 0 3.68.67 5.05 1.98l3.77-3.77C18.54 1.14 15.55 0 12 0 7.31 0 3.25 2.69 1.27 6.62l4.41 3.42C6.72 7.05 9.14 5.04 12 5.04z"
                      />
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.54-1.15 2.84-2.44 3.71l3.79 2.94c2.22-2.05 3.67-5.07 3.67-8.89z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.68 14.04A7.13 7.13 0 0 1 5.29 12c0-.71.13-1.4.39-2.04L1.27 6.54A11.97 11.97 0 0 0 0 12c0 1.94.46 3.77 1.27 5.46l4.41-3.42z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.79-2.94c-1.07.72-2.43 1.16-4.14 1.16-2.86 0-5.28-2.01-6.32-4.72l-4.41 3.42C3.25 21.31 7.31 24 12 24z"
                      />
                    </svg>
                  )}
                  Continue with Google
                </button>
              </>
            )}
          </div>

          {/* Transparent Footer Notice */}
          <div className="mt-5 flex items-center justify-center gap-2 text-[11px] text-slate-400 text-center px-2">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span>
              Protected by Firebase Auth · DEMO environment only (no real deposits accepted)
            </span>
          </div>
        </div>
      </main>

      {/* Terms and Conditions & Financial Safety Modal */}
      {showTermsModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="terms-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#0d1d38] border border-[#d4a843]/30 text-slate-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h3 id="terms-modal-title" className="text-base font-bold text-white">
                Terms &amp; Financial Safety Notice
              </h3>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                aria-label="Close terms dialog"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5 overflow-y-auto space-y-4 text-sm text-slate-300 leading-relaxed">
              <p>
                <strong className="text-white">1. Sandbox / DEMO Mode Only:</strong> Sajid Trading
                currently operates as a transparent demonstration portal. All displayed wallet
                figures (&ldquo;Today Balance&rdquo;, &ldquo;Invested Balance&rdquo;) are strictly
                labeled <strong className="text-[#f0cf72]">DEMO</strong> and hold no monetary value.
              </p>
              <p>
                <strong className="text-white">2. No Real Deposits or Withdrawals:</strong> Do not
                transfer real money or share bank credentials. Real payments are disabled until a
                legally authorized payment service provider and required financial compliance
                approvals are integrated.
              </p>
              <p>
                <strong className="text-white">3. No Guaranteed Returns or MLM Payouts:</strong>{' '}
                Plans, checklist tasks, and team invite codes are provided solely to evaluate
                application workflows. No investment returns, profits, or referral commissions are
                promised or accrued.
              </p>
              <p>
                <strong className="text-white">4. Account Privacy:</strong> Your email address and
                mobile number are stored in your private Firestore profile and restricted by
                security rules to you and authorized administrators.
              </p>
            </div>
            <div className="px-6 py-4 border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setAcceptedTerms(true);
                  setShowTermsModal(false);
                }}
                className="min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-[#d4a843] to-[#f0cf72] text-[#071224] text-xs font-bold cursor-pointer"
              >
                Accept &amp; Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
