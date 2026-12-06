import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { UserProfile } from '../lib/types';

export interface PendingRegistrationDraft {
  username: string;
  mobile: string;
  referredByCode: string;
}

const DRAFT_STORAGE_KEY = 'sajid_trading_pending_profile_draft';

export function savePendingDraft(draft: PendingRegistrationDraft): void {
  try {
    sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadPendingDraft(): PendingRegistrationDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingRegistrationDraft>;
    if (typeof parsed.username === 'string' && typeof parsed.mobile === 'string') {
      return {
        username: parsed.username,
        mobile: parsed.mobile,
        referredByCode: typeof parsed.referredByCode === 'string' ? parsed.referredByCode : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearPendingDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  profileLoading: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    draft: PendingRegistrationDraft,
  ) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  reloadCurrentUser: () => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setIsAdminDoc(false);
        setProfileLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;
  const emailVerified = Boolean(user?.emailVerified);
  const userEmail = user?.email ?? null;

  useEffect(() => {
    if (!authReady || !uid) {
      setProfile(null);
      setIsAdminDoc(false);
      setProfileLoading(false);
      return;
    }

    setProfileLoading(true);
    const profilePath = `users/${uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          setProfile(null);
        }
        setProfileLoading(false);
      },
      (error) => {
        setProfileLoading(false);
        handleFirestoreError(error, OperationType.GET, profilePath);
      },
    );

    const checkAdmin = async () => {
      if (!emailVerified) {
        setIsAdminDoc(false);
        return;
      }
      if (userEmail === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAdminDoc(true);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'admins', uid));
        setIsAdminDoc(snap.exists());
      } catch {
        setIsAdminDoc(false);
      }
    };
    void checkAdmin();

    return () => {
      unsubProfile();
    };
  }, [authReady, uid, emailVerified, userEmail, reloadTick]);

  const isAdmin = useMemo(() => {
    if (!user || !user.emailVerified) return false;
    return user.email === BOOTSTRAPPED_ADMIN_EMAIL || isAdminDoc;
  }, [user, isAdminDoc]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const registerWithEmail = useCallback(
    async (email: string, password: string, draft: PendingRegistrationDraft) => {
      savePendingDraft(draft);
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (!cred.user.emailVerified) {
        await sendEmailVerification(cred.user);
      }
    },
    [],
  );

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) throw new Error('No active account session.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const reloadCurrentUser = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    setUser(auth.currentUser);
    setReloadTick((t) => t + 1);
    return Boolean(auth.currentUser.emailVerified);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const logout = useCallback(async () => {
    clearPendingDraft();
    await signOut(auth);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      profileLoading,
      isAdmin,
      signInWithGoogle,
      registerWithEmail,
      loginWithEmail,
      resendVerificationEmail,
      reloadCurrentUser,
      sendPasswordReset,
      logout,
    }),
    [
      user,
      profile,
      authReady,
      profileLoading,
      isAdmin,
      signInWithGoogle,
      registerWithEmail,
      loginWithEmail,
      resendVerificationEmail,
      reloadCurrentUser,
      sendPasswordReset,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
