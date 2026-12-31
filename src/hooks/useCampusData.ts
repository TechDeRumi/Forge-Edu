import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  reloadAuthUser,
  resendVerificationEmail,
  resetPasswordByEmail,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
  signUpWithEmail,
  updateAuthDisplayName,
} from '../firebase';
import {
  BookmarkRecord,
  CertificateRecord,
  CertificateTemplate,
  CommunityPost,
  LessonNoteRecord,
  LessonProgressRecord,
  PostComment,
  PostTopic,
  QuizAttemptRecord,
  TrackName,
  UserProfile,
} from '../types/campus';
import { PROGRAMS } from '../data/curriculum';
import { BUILT_IN_QUIZZES, getDefaultCertificateTemplate } from '../data/quizzes';

const GUEST_STORAGE_KEY = 'founderz_campus_guest_v2';

interface GuestState {
  progress: Record<string, LessonProgressRecord>;
  notes: LessonNoteRecord[];
  bookmarks: Record<string, BookmarkRecord>;
  rsvps: Record<string, boolean>;
  certificates: CertificateRecord[];
  quizAttempts: Record<string, QuizAttemptRecord>;
  likedPosts: Record<string, boolean>;
  theme: 'dark' | 'light';
  displayName?: string;
  roleTitle?: string;
  track?: TrackName;
  weeklyGoalMinutes?: number;
}

const DEFAULT_GUEST: GuestState = {
  progress: {},
  notes: [],
  bookmarks: {},
  rsvps: {},
  certificates: [],
  quizAttempts: {},
  likedPosts: {},
  theme: 'dark',
  displayName: 'Campus Learner',
  roleTitle: 'AI Business Track',
  track: 'AI Strategy',
  weeklyGoalMinutes: 120,
};

function readGuestState(): GuestState {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return DEFAULT_GUEST;
    const parsed = JSON.parse(raw) as Partial<GuestState>;
    return { ...DEFAULT_GUEST, ...parsed };
  } catch {
    return DEFAULT_GUEST;
  }
}

function writeGuestState(state: GuestState) {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in sandboxed iframes
  }
}

function safeId(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FZ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function makeCertCode(programId: string): string {
  const short = programId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `FRG-2026-${short}-${rand}`;
}

export function useCampusData() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [emailVerificationTick, setEmailVerificationTick] = useState(0);

  const [guestState, setGuestState] = useState<GuestState>(() => readGuestState());

  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudProgress, setCloudProgress] = useState<Record<string, LessonProgressRecord>>({});
  const [cloudNotes, setCloudNotes] = useState<LessonNoteRecord[]>([]);
  const [cloudBookmarks, setCloudBookmarks] = useState<Record<string, BookmarkRecord>>({});
  const [cloudRsvps, setCloudRsvps] = useState<Record<string, boolean>>({});
  const [cloudCertificates, setCloudCertificates] = useState<CertificateRecord[]>([]);
  const [cloudQuizAttempts, setCloudQuizAttempts] = useState<Record<string, QuizAttemptRecord>>({});
  const [cloudPosts, setCloudPosts] = useState<CommunityPost[]>([]);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Ensure user profile doc exists in Firestore after verified sign-in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !user.email) {
      setCloudProfile(null);
      return;
    }

    const uid = user.uid;
    const profileRef = doc(db, 'users', uid);

    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(profileRef);
        if (cancelled) return;
        if (!snap.exists()) {
          const newProfile = {
            uid,
            displayName: (user.displayName || user.email!.split('@')[0]).slice(0, 100),
            email: user.email!.slice(0, 200),
            roleTitle: 'AI Strategy Cohort Learner',
            track: 'AI Strategy' as TrackName,
            weeklyGoalMinutes: 120,
            streakDays: 3,
            totalXp: 60,
            theme: guestState.theme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(profileRef, newProfile);
          setCloudProfile({
            uid: newProfile.uid,
            displayName: newProfile.displayName,
            email: newProfile.email,
            roleTitle: newProfile.roleTitle,
            track: newProfile.track,
            weeklyGoalMinutes: newProfile.weeklyGoalMinutes,
            streakDays: newProfile.streakDays,
            totalXp: newProfile.totalXp,
            theme: newProfile.theme,
          });
        } else {
          const d = snap.data();
          setCloudProfile({
            uid: d.uid,
            displayName: d.displayName,
            email: d.email,
            roleTitle: d.roleTitle,
            track: d.track,
            weeklyGoalMinutes: d.weeklyGoalMinutes,
            streakDays: d.streakDays,
            totalXp: d.totalXp,
            theme: d.theme === 'light' ? 'light' : 'dark',
          });
        }
      } catch {
        // Gracefully ignore transient offline or sign-out races on profile bootstrap
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid, user?.emailVerified, user?.email, emailVerificationTick]);

  // Live Firestore subscriptions for signed-in verified user
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCloudProgress({});
      setCloudNotes([]);
      setCloudBookmarks({});
      setCloudRsvps({});
      setCloudCertificates([]);
      setCloudQuizAttempts({});
      return;
    }

    const uid = user.uid;

    const progressPath = `users/${uid}/progress`;
    const unsubProgress = onSnapshot(
      query(collection(db, progressPath), where('userId', '==', uid), limit(200)),
      (snap) => {
        const next: Record<string, LessonProgressRecord> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          next[docSnap.id] = {
            programId: d.programId,
            lessonId: d.lessonId,
            completed: Boolean(d.completed),
            watchedSeconds: Number(d.watchedSeconds || 0),
            exerciseResponse: d.exerciseResponse || '',
            updatedAtMs: toMs(d.updatedAt),
          };
        });
        setCloudProgress(next);
      },
      () => {}
    );

    const notesPath = `users/${uid}/notes`;
    const unsubNotes = onSnapshot(
      query(collection(db, notesPath), where('userId', '==', uid), limit(150)),
      (snap) => {
        const items: LessonNoteRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          items.push({
            id: docSnap.id,
            programId: d.programId,
            lessonId: d.lessonId,
            timestampLabel: d.timestampLabel,
            content: d.content,
            createdAtMs: toMs(d.createdAt),
          });
        });
        items.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudNotes(items);
      },
      () => {}
    );

    const bookmarksPath = `users/${uid}/bookmarks`;
    const unsubBookmarks = onSnapshot(
      query(collection(db, bookmarksPath), where('userId', '==', uid), limit(100)),
      (snap) => {
        const next: Record<string, BookmarkRecord> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          next[docSnap.id] = {
            itemType: d.itemType,
            itemId: d.itemId,
            title: d.title,
            createdAtMs: toMs(d.createdAt),
          };
        });
        setCloudBookmarks(next);
      },
      () => {}
    );

    const rsvpsPath = `users/${uid}/rsvps`;
    const unsubRsvps = onSnapshot(
      query(collection(db, rsvpsPath), where('userId', '==', uid), limit(100)),
      (snap) => {
        const next: Record<string, boolean> = {};
        snap.forEach((docSnap) => {
          next[docSnap.id] = true;
        });
        setCloudRsvps(next);
      },
      () => {}
    );

    const certsPath = `users/${uid}/certificates`;
    const unsubCerts = onSnapshot(
      query(collection(db, certsPath), where('userId', '==', uid), limit(50)),
      (snap) => {
        const next: CertificateRecord[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          next.push({
            id: docSnap.id,
            programId: d.programId,
            programTitle: d.programTitle,
            recipientName: d.recipientName,
            verificationCode: d.verificationCode,
            issuerName: d.issuerName,
            issuerType: d.issuerType,
            certificateTitle: d.certificateTitle,
            badgeLabel: d.badgeLabel,
            subtitle: d.subtitle,
            accentColor: d.accentColor,
            sealText: d.sealText,
            signerName: d.signerName,
            signerTitle: d.signerTitle,
            quizScore: typeof d.quizScore === 'number' ? d.quizScore : undefined,
            issuedAtMs: toMs(d.issuedAt),
          });
        });
        next.sort((a, b) => b.issuedAtMs - a.issuedAtMs);
        setCloudCertificates(next);
      },
      () => {}
    );

    const quizPath = `users/${uid}/quizAttempts`;
    const unsubQuizzes = onSnapshot(
      query(collection(db, quizPath), where('userId', '==', uid), limit(100)),
      (snap) => {
        const next: Record<string, QuizAttemptRecord> = {};
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          next[docSnap.id] = {
            programId: d.programId,
            scorePercent: Number(d.scorePercent || 0),
            correctCount: Number(d.correctCount || 0),
            totalCount: Number(d.totalCount || 0),
            passed: Boolean(d.passed),
            updatedAtMs: toMs(d.updatedAt),
          };
        });
        setCloudQuizAttempts(next);
      },
      () => {}
    );

    return () => {
      unsubProgress();
      unsubNotes();
      unsubBookmarks();
      unsubRsvps();
      unsubCerts();
      unsubQuizzes();
    };
  }, [authReady, user?.uid, user?.emailVerified, emailVerificationTick]);

  // Subscribe to public community posts (readable by guests and signed-in learners)
  useEffect(() => {
    if (!authReady) return;
    const postsPath = 'communityPosts';
    const q = query(
      collection(db, postsPath),
      where('visibility', '==', 'public'),
      limit(50)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: CommunityPost[] = [];
        snap.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            authorId: d.authorId,
            authorName: d.authorName,
            authorInitials: d.authorInitials,
            authorRole: d.authorRole,
            topic: d.topic,
            title: d.title,
            body: d.body,
            visibility: 'public',
            likesCount: Number(d.likesCount || 0),
            commentsCount: Number(d.commentsCount || 0),
            createdAtMs: toMs(d.createdAt),
          });
        });
        list.sort((a, b) => b.createdAtMs - a.createdAtMs);
        setCloudPosts(list);
      },
      () => {}
    );
    return unsub;
  }, [authReady]);

  // Unified getters
  const isCloudActive = Boolean(user && user.emailVerified);
  const isEmailUnverified = Boolean(user && !user.emailVerified);
  const progress = isCloudActive ? cloudProgress : guestState.progress;
  const notes = isCloudActive ? cloudNotes : guestState.notes;
  const bookmarks = isCloudActive ? cloudBookmarks : guestState.bookmarks;
  const rsvps = isCloudActive ? cloudRsvps : guestState.rsvps;
  const certificates = isCloudActive ? cloudCertificates : guestState.certificates;
  const quizAttempts = isCloudActive ? cloudQuizAttempts : (guestState.quizAttempts || {});
  const theme = isCloudActive ? cloudProfile?.theme ?? guestState.theme : guestState.theme;

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Strictly real-time Firestore community posts (no static mock posts)
  const communityPosts = useMemo(() => cloudPosts, [cloudPosts]);

  // Computed metrics
  const completedLessonsCount = useMemo(
    () => Object.values(progress).filter((p) => p.completed).length,
    [progress]
  );

  const totalLessonsCount = useMemo(
    () =>
      PROGRAMS.reduce(
        (acc, p) => acc + p.modules.reduce((mAcc, m) => mAcc + m.lessons.length, 0),
        0
      ),
    []
  );

  const totalLearningMinutes = useMemo(() => {
    let sec = 0;
    Object.values(progress).forEach((p) => {
      sec += p.watchedSeconds || 0;
    });
    return Math.max(Math.round(sec / 60), completedLessonsCount * 7);
  }, [progress, completedLessonsCount]);

  const totalXp = useMemo(() => {
    if (isCloudActive && cloudProfile) return cloudProfile.totalXp;
    let xp = 0;
    PROGRAMS.forEach((p) =>
      p.modules.forEach((m) =>
        m.lessons.forEach((l) => {
          if (progress[`${p.id}_${l.id}`]?.completed) {
            xp += l.xp;
          }
        })
      )
    );
    return xp;
  }, [isCloudActive, cloudProfile, progress]);

  const getProgramProgress = useCallback(
    (programId: string) => {
      const program = PROGRAMS.find((p) => p.id === programId);
      if (!program) return { completed: 0, total: 0, percent: 0 };
      const allLessons = program.modules.flatMap((m) => m.lessons);
      const completed = allLessons.filter(
        (l) => progress[`${programId}_${l.id}`]?.completed
      ).length;
      const total = allLessons.length;
      return {
        completed,
        total,
        percent: total > 0 ? Math.round((completed / total) * 100) : 0,
      };
    },
    [progress]
  );

  // Actions
  const formatEmailAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not yet enabled in Firebase Console. Open Authentication → Sign-in method → Email/Password and enable it, or use Continue with Google.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account already exists for this email. Switch to Sign in instead.';
    }
    if (code === 'auth/invalid-email') {
      return 'Please enter a valid email address (company, .edu, or @gmail.com).';
    }
    if (code === 'auth/weak-password') {
      return 'Please choose a password with at least 6 characters.';
    }
    if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
      return 'Incorrect email or password. Try again or reset your password.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Please wait a moment and try again.';
    }
    return err instanceof Error ? err.message : 'Unable to complete email sign-in.';
  };

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('Signed in to Forge');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      setAuthError(msg);
      showToast('Sign-in was cancelled or blocked');
    } finally {
      setIsSigningIn(false);
    }
  }, [showToast]);

  const handleEmailSignUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      setAuthError(null);
      setIsSigningIn(true);
      try {
        await signUpWithEmail(email, password, displayName);
        setEmailVerificationTick((n) => n + 1);
        showToast('Account created — check your email to verify');
        return true;
      } catch (err) {
        const msg = formatEmailAuthError(err);
        setAuthError(msg);
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [showToast]
  );

  const handleEmailSignIn = useCallback(
    async (email: string, password: string) => {
      setAuthError(null);
      setIsSigningIn(true);
      try {
        const cred = await signInWithEmail(email, password);
        setEmailVerificationTick((n) => n + 1);
        if (cred.user.emailVerified) {
          showToast('Signed in to Forge');
        } else {
          showToast('Please verify your email address to continue');
        }
        return true;
      } catch (err) {
        const msg = formatEmailAuthError(err);
        setAuthError(msg);
        return false;
      } finally {
        setIsSigningIn(false);
      }
    },
    [showToast]
  );

  const handleResendVerification = useCallback(async () => {
    setAuthError(null);
    try {
      await resendVerificationEmail();
      showToast('Verification link resent to your inbox');
      return true;
    } catch (err) {
      const msg = formatEmailAuthError(err);
      setAuthError(msg);
      return false;
    }
  }, [showToast]);

  const handleRefreshEmailVerification = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const refreshed = await reloadAuthUser();
      setEmailVerificationTick((n) => n + 1);
      if (refreshed?.emailVerified) {
        showToast('Email verified! Welcome to Forge');
        return true;
      }
      setAuthError('Your email is not verified yet. Open the verification link in your inbox (or spam folder), then click check again.');
      return false;
    } catch (err) {
      setAuthError(formatEmailAuthError(err));
      return false;
    } finally {
      setIsSigningIn(false);
    }
  }, [showToast]);

  const handleResetPassword = useCallback(
    async (email: string) => {
      setAuthError(null);
      if (!email.trim()) {
        setAuthError('Enter your email address first to receive a reset link.');
        return false;
      }
      try {
        await resetPasswordByEmail(email);
        showToast('Password reset link sent to your email');
        return true;
      } catch (err) {
        setAuthError(formatEmailAuthError(err));
        return false;
      }
    },
    [showToast]
  );

  const handleSignOut = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutUser();
      setEmailVerificationTick((n) => n + 1);
      showToast('Signed out');
    } catch {
      showToast('Unable to sign out right now');
    }
  }, [showToast]);

  const toggleTheme = useCallback(async () => {
    const nextTheme: 'dark' | 'light' = theme === 'dark' ? 'light' : 'dark';
    const nextGuest = { ...guestState, theme: nextTheme };
    setGuestState(nextGuest);
    writeGuestState(nextGuest);

    if (isCloudActive && user && cloudProfile) {
      const ref = doc(db, 'users', user.uid);
      try {
        await updateDoc(ref, { theme: nextTheme, updatedAt: serverTimestamp() });
        setCloudProfile((prev) => (prev ? { ...prev, theme: nextTheme } : prev));
      } catch {
        // Local theme already applied; ignore transient network error
      }
    }
  }, [theme, guestState, isCloudActive, user, cloudProfile]);

  const updateUserProfile = useCallback(
    async (input: {
      displayName: string;
      roleTitle: string;
      track: TrackName;
      weeklyGoalMinutes: number;
      theme: 'dark' | 'light';
    }): Promise<boolean> => {
      const cleanName = input.displayName.trim().slice(0, 100);
      const cleanRole = input.roleTitle.trim().slice(0, 80);
      const cleanTrack = input.track.trim().slice(0, 60) || 'AI Strategy';
      const goalNum = Math.min(1200, Math.max(15, Math.round(Number(input.weeklyGoalMinutes) || 120)));
      const nextTheme: 'dark' | 'light' = input.theme === 'light' ? 'light' : 'dark';

      if (cleanName.length < 1 || cleanTrack.length < 2) {
        return false;
      }

      const nextGuest: GuestState = {
        ...guestState,
        displayName: cleanName,
        roleTitle: cleanRole,
        track: cleanTrack,
        weeklyGoalMinutes: goalNum,
        theme: nextTheme,
      };
      setGuestState(nextGuest);
      writeGuestState(nextGuest);

      if (!isCloudActive || !user || !user.email) {
        showToast('Profile saved locally');
        return true;
      }

      const ref = doc(db, 'users', user.uid);
      try {
        if (cloudProfile) {
          await updateDoc(ref, {
            displayName: cleanName,
            roleTitle: cleanRole,
            track: cleanTrack,
            weeklyGoalMinutes: goalNum,
            theme: nextTheme,
            updatedAt: serverTimestamp(),
          });
          setCloudProfile({
            ...cloudProfile,
            displayName: cleanName,
            roleTitle: cleanRole,
            track: cleanTrack,
            weeklyGoalMinutes: goalNum,
            theme: nextTheme,
          });
        } else {
          const freshProfile = {
            uid: user.uid,
            displayName: cleanName,
            email: user.email.slice(0, 200),
            roleTitle: cleanRole,
            track: cleanTrack,
            weeklyGoalMinutes: goalNum,
            streakDays: 0,
            totalXp: 60,
            theme: nextTheme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(ref, freshProfile);
          setCloudProfile({
            uid: user.uid,
            displayName: cleanName,
            email: user.email.slice(0, 200),
            roleTitle: cleanRole,
            track: cleanTrack,
            weeklyGoalMinutes: goalNum,
            streakDays: 0,
            totalXp: 60,
            theme: nextTheme,
          });
        }
        await updateAuthDisplayName(cleanName);
        showToast('Profile updated');
        return true;
      } catch {
        showToast('Could not sync profile right now');
        return false;
      }
    },
    [guestState, isCloudActive, user, cloudProfile, showToast]
  );

  const issueVerifiedCertificate = useCallback(
    async (opts: {
      programId: string;
      programTitle: string;
      shortTitle?: string;
      instructor?: string;
      template?: CertificateTemplate;
      quizScore: number;
    }) => {
      const { programId, programTitle, shortTitle, instructor, template, quizScore } = opts;
      const alreadyIssued = certificates.some((c) => c.programId === programId);
      if (alreadyIssued) return true;

      const effectiveTemplate =
        template ||
        getDefaultCertificateTemplate(programId, programTitle, instructor || 'Forge Faculty');

      const certId = safeId(`cert_${programId}`);
      const recipientName = (
        (isCloudActive ? cloudProfile?.displayName : 'Campus Learner') || 'Campus Learner'
      ).slice(0, 100);
      const code = makeCertCode(programId);

      const safeAccent = /^#[0-9a-fA-F]{6}$/.test(effectiveTemplate.accentColor || '')
        ? effectiveTemplate.accentColor
        : '#5045C8';

      if (isCloudActive && user) {
        const path = `users/${user.uid}/certificates/${certId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'certificates', certId), {
            userId: user.uid,
            programId: safeId(programId),
            programTitle: programTitle.slice(0, 140),
            recipientName,
            verificationCode: code,
            issuerName: (effectiveTemplate.issuerName || 'Forge').slice(0, 120),
            issuerType: effectiveTemplate.issuerType || 'forge',
            certificateTitle: (effectiveTemplate.certificateTitle || 'Certificate of Mastery').slice(0, 100),
            badgeLabel: (effectiveTemplate.badgeLabel || 'Verified Graduate').slice(0, 60),
            subtitle: (effectiveTemplate.subtitle || '').slice(0, 220),
            accentColor: safeAccent,
            sealText: (effectiveTemplate.sealText || 'VERIFIED 2026').slice(0, 40),
            signerName: (effectiveTemplate.signerName || '').slice(0, 80),
            signerTitle: (effectiveTemplate.signerTitle || '').slice(0, 80),
            quizScore: Math.round(Math.max(0, Math.min(100, quizScore))),
            issuedAt: serverTimestamp(),
          });
          showToast(`Verified badge & certificate unlocked for ${shortTitle || programTitle}`);
          return true;
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        const newCert: CertificateRecord = {
          id: certId,
          programId,
          programTitle,
          recipientName,
          verificationCode: code,
          issuerName: effectiveTemplate.issuerName || 'Forge',
          issuerType: effectiveTemplate.issuerType || 'forge',
          certificateTitle: effectiveTemplate.certificateTitle || 'Certificate of Mastery',
          badgeLabel: effectiveTemplate.badgeLabel || 'Verified Graduate',
          subtitle: effectiveTemplate.subtitle || '',
          accentColor: safeAccent,
          sealText: effectiveTemplate.sealText || 'VERIFIED 2026',
          signerName: effectiveTemplate.signerName || '',
          signerTitle: effectiveTemplate.signerTitle || '',
          quizScore: Math.round(Math.max(0, Math.min(100, quizScore))),
          issuedAtMs: Date.now(),
        };
        setGuestState((prev) => {
          const next = { ...prev, certificates: [newCert, ...prev.certificates] };
          writeGuestState(next);
          return next;
        });
        showToast(`Verified badge & certificate unlocked for ${shortTitle || programTitle}`);
        return true;
      }
    },
    [certificates, isCloudActive, cloudProfile, user, showToast]
  );

  const maybeIssueCertificate = useCallback(
    async (programId: string, updatedProgressMap: Record<string, LessonProgressRecord>) => {
      const program = PROGRAMS.find((p) => p.id === programId);
      if (!program) return;
      const allLessons = program.modules.flatMap((m) => m.lessons);
      const doneCount = allLessons.filter(
        (l) => updatedProgressMap[`${programId}_${l.id}`]?.completed
      ).length;
      if (doneCount < allLessons.length) return;

      const attempt = quizAttempts[programId];
      const hasQuiz = Boolean(BUILT_IN_QUIZZES[programId]);
      if (hasQuiz && !attempt?.passed) {
        showToast(`Lessons complete! Pass the final quiz to unlock your verified badge & certificate.`);
        return;
      }
      if (attempt?.passed) {
        await issueVerifiedCertificate({
          programId,
          programTitle: program.title,
          shortTitle: program.shortTitle,
          instructor: program.instructor,
          quizScore: attempt.scorePercent,
        });
      }
    },
    [quizAttempts, issueVerifiedCertificate, showToast]
  );

  const submitQuizAttempt = useCallback(
    async (opts: {
      programId: string;
      programTitle: string;
      shortTitle?: string;
      instructor?: string;
      template?: CertificateTemplate;
      correctCount: number;
      totalCount: number;
      passingScore: number;
      allLessonsCompleted: boolean;
    }) => {
      const id = safeId(opts.programId);
      const scorePercent = Math.round(
        (opts.correctCount / Math.max(opts.totalCount, 1)) * 100
      );
      const passed = scorePercent >= opts.passingScore;
      const prev = quizAttempts[id];
      const keepPassed = Boolean(prev?.passed || passed);
      const bestScore = Math.max(prev?.scorePercent || 0, scorePercent);

      const attempt: QuizAttemptRecord = {
        programId: id,
        scorePercent: keepPassed ? bestScore : scorePercent,
        correctCount: opts.correctCount,
        totalCount: opts.totalCount,
        passed: keepPassed,
        updatedAtMs: Date.now(),
      };

      if (isCloudActive && user) {
        const path = `users/${user.uid}/quizAttempts/${id}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'quizAttempts', id), {
            userId: user.uid,
            programId: id,
            scorePercent: attempt.scorePercent,
            correctCount: attempt.correctCount,
            totalCount: attempt.totalCount,
            passed: attempt.passed,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      } else {
        setGuestState((prevGuest) => {
          const next = {
            ...prevGuest,
            quizAttempts: { ...(prevGuest.quizAttempts || {}), [id]: attempt },
          };
          writeGuestState(next);
          return next;
        });
      }

      if (passed && opts.allLessonsCompleted) {
        await issueVerifiedCertificate({
          programId: id,
          programTitle: opts.programTitle,
          shortTitle: opts.shortTitle,
          instructor: opts.instructor,
          template: opts.template,
          quizScore: bestScore,
        });
      } else if (passed) {
        showToast(`Quiz passed (${scorePercent}%)! Complete remaining lessons to mint your certificate.`);
      } else {
        showToast(`Score ${scorePercent}%. You need ${opts.passingScore}% to pass — try again.`);
      }
      return { scorePercent, passed };
    },
    [quizAttempts, isCloudActive, user, issueVerifiedCertificate, showToast]
  );

  const toggleLessonComplete = useCallback(
    async (
      programId: string,
      lessonId: string,
      durationSec: number,
      xpAmount: number,
      forceComplete?: boolean
    ) => {
      const key = safeId(`${programId}_${lessonId}`);
      const current = progress[key];
      const nextCompleted =
        typeof forceComplete === 'boolean' ? forceComplete : !current?.completed;
      const watchedSeconds = nextCompleted
        ? Math.max(durationSec, current?.watchedSeconds || 0)
        : current?.watchedSeconds || 0;

      const optimisticEntry: LessonProgressRecord = {
        programId,
        lessonId,
        completed: nextCompleted,
        watchedSeconds,
        exerciseResponse: current?.exerciseResponse || '',
        updatedAtMs: Date.now(),
      };
      const nextMap = { ...progress, [key]: optimisticEntry };

      if (isCloudActive && user) {
        const path = `users/${user.uid}/progress/${key}`;
        try {
          if (current) {
            await updateDoc(doc(db, 'users', user.uid, 'progress', key), {
              completed: nextCompleted,
              watchedSeconds,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'users', user.uid, 'progress', key), {
              userId: user.uid,
              programId,
              lessonId,
              completed: nextCompleted,
              watchedSeconds,
              exerciseResponse: '',
              updatedAt: serverTimestamp(),
            });
          }
          if (nextCompleted && !current?.completed && cloudProfile) {
            const newXp = Math.min(1000000, cloudProfile.totalXp + xpAmount);
            await updateDoc(doc(db, 'users', user.uid), {
              totalXp: newXp,
              updatedAt: serverTimestamp(),
            });
            setCloudProfile((prev) => (prev ? { ...prev, totalXp: newXp } : prev));
          }
          showToast(nextCompleted ? `Lesson completed (+${xpAmount} XP)` : 'Marked incomplete');
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      } else {
        setGuestState((prev) => {
          const next = { ...prev, progress: { ...prev.progress, [key]: optimisticEntry } };
          writeGuestState(next);
          return next;
        });
        showToast(nextCompleted ? `Lesson completed (+${xpAmount} XP)` : 'Marked incomplete');
      }

      if (nextCompleted) {
        await maybeIssueCertificate(programId, nextMap);
      }
    },
    [progress, isCloudActive, user, cloudProfile, showToast, maybeIssueCertificate]
  );

  const saveExerciseResponse = useCallback(
    async (programId: string, lessonId: string, responseText: string, xpAmount: number) => {
      const clean = responseText.trim().slice(0, 2500);
      if (!clean) return;
      const key = safeId(`${programId}_${lessonId}`);
      const current = progress[key];
      const nextEntry: LessonProgressRecord = {
        programId,
        lessonId,
        completed: true,
        watchedSeconds: current?.watchedSeconds || 300,
        exerciseResponse: clean,
        updatedAtMs: Date.now(),
      };
      const nextMap = { ...progress, [key]: nextEntry };

      if (isCloudActive && user) {
        const path = `users/${user.uid}/progress/${key}`;
        try {
          if (current) {
            await updateDoc(doc(db, 'users', user.uid, 'progress', key), {
              completed: true,
              exerciseResponse: clean,
              watchedSeconds: nextEntry.watchedSeconds,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'users', user.uid, 'progress', key), {
              userId: user.uid,
              programId,
              lessonId,
              completed: true,
              watchedSeconds: nextEntry.watchedSeconds,
              exerciseResponse: clean,
              updatedAt: serverTimestamp(),
            });
          }
          if (!current?.completed && cloudProfile) {
            const newXp = Math.min(1000000, cloudProfile.totalXp + xpAmount);
            await updateDoc(doc(db, 'users', user.uid), {
              totalXp: newXp,
              updatedAt: serverTimestamp(),
            });
            setCloudProfile((prev) => (prev ? { ...prev, totalXp: newXp } : prev));
          }
          showToast('Applied exercise saved');
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      } else {
        setGuestState((prev) => {
          const next = { ...prev, progress: { ...prev.progress, [key]: nextEntry } };
          writeGuestState(next);
          return next;
        });
        showToast('Applied exercise saved');
      }
      await maybeIssueCertificate(programId, nextMap);
    },
    [progress, isCloudActive, user, cloudProfile, showToast, maybeIssueCertificate]
  );

  const addNote = useCallback(
    async (programId: string, lessonId: string, timestampLabel: string, content: string) => {
      const cleanContent = content.trim().slice(0, 2000);
      const cleanTime = timestampLabel.trim().slice(0, 12) || '00:00';
      if (!cleanContent) return;
      const noteId = safeId(`note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);

      if (isCloudActive && user) {
        const path = `users/${user.uid}/notes/${noteId}`;
        try {
          await setDoc(doc(db, 'users', user.uid, 'notes', noteId), {
            userId: user.uid,
            programId,
            lessonId,
            timestampLabel: cleanTime,
            content: cleanContent,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          showToast('Note saved to your campus');
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        const newNote: LessonNoteRecord = {
          id: noteId,
          programId,
          lessonId,
          timestampLabel: cleanTime,
          content: cleanContent,
          createdAtMs: Date.now(),
        };
        setGuestState((prev) => {
          const next = { ...prev, notes: [newNote, ...prev.notes] };
          writeGuestState(next);
          return next;
        });
        showToast('Note saved locally');
      }
    },
    [isCloudActive, user, showToast]
  );

  const deleteNote = useCallback(
    async (noteId: string) => {
      if (isCloudActive && user) {
        const path = `users/${user.uid}/notes/${noteId}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'notes', noteId));
          showToast('Note removed');
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setGuestState((prev) => {
          const next = { ...prev, notes: prev.notes.filter((n) => n.id !== noteId) };
          writeGuestState(next);
          return next;
        });
        showToast('Note removed');
      }
    },
    [isCloudActive, user, showToast]
  );

  const toggleBookmark = useCallback(
    async (itemType: 'lesson' | 'toolkit' | 'program', itemId: string, title: string) => {
      const id = safeId(itemId);
      const exists = Boolean(bookmarks[id]);
      if (isCloudActive && user) {
        const path = `users/${user.uid}/bookmarks/${id}`;
        try {
          if (exists) {
            await deleteDoc(doc(db, 'users', user.uid, 'bookmarks', id));
            showToast('Removed from saved items');
          } else {
            await setDoc(doc(db, 'users', user.uid, 'bookmarks', id), {
              userId: user.uid,
              itemType,
              itemId: id,
              title: title.slice(0, 160),
              createdAt: serverTimestamp(),
            });
            showToast('Saved to your library');
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      } else {
        setGuestState((prev) => {
          const nextBookmarks = { ...prev.bookmarks };
          if (exists) {
            delete nextBookmarks[id];
          } else {
            nextBookmarks[id] = {
              itemType,
              itemId: id,
              title,
              createdAtMs: Date.now(),
            };
          }
          const next = { ...prev, bookmarks: nextBookmarks };
          writeGuestState(next);
          return next;
        });
        showToast(exists ? 'Removed from saved items' : 'Saved to your library');
      }
    },
    [bookmarks, isCloudActive, user, showToast]
  );

  const toggleEventRsvp = useCallback(
    async (eventId: string) => {
      const id = safeId(eventId);
      const exists = Boolean(rsvps[id]);
      if (isCloudActive && user) {
        const path = `users/${user.uid}/rsvps/${id}`;
        try {
          if (exists) {
            await deleteDoc(doc(db, 'users', user.uid, 'rsvps', id));
            showToast('Registration cancelled');
          } else {
            await setDoc(doc(db, 'users', user.uid, 'rsvps', id), {
              userId: user.uid,
              eventId: id,
              status: 'registered',
              createdAt: serverTimestamp(),
            });
            showToast('Seat reserved for live session');
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      } else {
        setGuestState((prev) => {
          const nextRsvps = { ...prev.rsvps };
          if (exists) {
            delete nextRsvps[id];
          } else {
            nextRsvps[id] = true;
          }
          const next = { ...prev, rsvps: nextRsvps };
          writeGuestState(next);
          return next;
        });
        showToast(exists ? 'Registration cancelled' : 'Seat reserved for live session');
      }
    },
    [rsvps, isCloudActive, user, showToast]
  );

  const createCommunityPost = useCallback(
    async (topic: PostTopic, title: string, body: string) => {
      const cleanTitle = title.trim().slice(0, 140);
      const cleanBody = body.trim().slice(0, 2000);
      if (cleanTitle.length < 3 || cleanBody.length < 10) {
        showToast('Enter a title and at least 10 characters');
        return false;
      }

      if (!isCloudActive || !user) {
        showToast('Sign in with Google to publish to the community');
        return false;
      }

      const postId = safeId(`post_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const authorName = (cloudProfile?.displayName || user.displayName || 'Learner').slice(0, 80);
      const path = `communityPosts/${postId}`;
      try {
        await setDoc(doc(db, 'communityPosts', postId), {
          authorId: user.uid,
          authorName,
          authorInitials: makeInitials(authorName),
          authorRole: (cloudProfile?.roleTitle || 'Campus Member').slice(0, 80),
          topic,
          title: cleanTitle,
          body: cleanBody,
          visibility: 'public',
          likesCount: 0,
          commentsCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Discussion published');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [isCloudActive, user, cloudProfile, showToast]
  );

  const togglePostLike = useCallback(
    async (post: CommunityPost) => {
      if (post.isFeatured) {
        setGuestState((prev) => {
          const liked = Boolean(prev.likedPosts[post.id]);
          const next = {
            ...prev,
            likedPosts: { ...prev.likedPosts, [post.id]: !liked },
          };
          writeGuestState(next);
          return next;
        });
        return;
      }

      if (!isCloudActive || !user) {
        showToast('Sign in with Google to like community posts');
        return;
      }

      const likeRef = doc(db, 'communityPosts', post.id, 'likes', user.uid);
      const postRef = doc(db, 'communityPosts', post.id);
      const isCurrentlyLiked = Boolean(likedPostIds[post.id]);

      try {
        const batch = writeBatch(db);
        if (isCurrentlyLiked) {
          batch.delete(likeRef);
          batch.update(postRef, {
            likesCount: Math.max(0, post.likesCount - 1),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(likeRef, {
            userId: user.uid,
            createdAt: serverTimestamp(),
          });
          batch.update(postRef, {
            likesCount: post.likesCount + 1,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        setLikedPostIds((prev) => ({ ...prev, [post.id]: !isCurrentlyLiked }));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `communityPosts/${post.id}`);
      }
    },
    [isCloudActive, user, likedPostIds, showToast]
  );

  const loadComments = useCallback(async (postId: string): Promise<PostComment[]> => {
    if (postId.startsWith('featured-')) return [];
    const path = `communityPosts/${postId}/comments`;
    try {
      const snap = await getDocs(query(collection(db, path), limit(50)));
      const list: PostComment[] = [];
      snap.forEach((docSnap) => {
        const d = docSnap.data();
        list.push({
          id: docSnap.id,
          authorId: d.authorId,
          authorName: d.authorName,
          body: d.body,
          createdAtMs: toMs(d.createdAt),
        });
      });
      list.sort((a, b) => a.createdAtMs - b.createdAtMs);
      return list;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }, []);

  const addComment = useCallback(
    async (post: CommunityPost, body: string) => {
      const clean = body.trim().slice(0, 800);
      if (!clean) return false;
      if (post.isFeatured) {
        showToast('Sign in & create a campus thread to start a live reply thread');
        return false;
      }
      if (!isCloudActive || !user) {
        showToast('Sign in with Google to reply');
        return false;
      }

      const commentId = safeId(`cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
      const authorName = (cloudProfile?.displayName || user.displayName || 'Learner').slice(0, 80);
      const commentRef = doc(db, 'communityPosts', post.id, 'comments', commentId);
      const postRef = doc(db, 'communityPosts', post.id);
      try {
        const batch = writeBatch(db);
        batch.set(commentRef, {
          authorId: user.uid,
          authorName,
          body: clean,
          createdAt: serverTimestamp(),
        });
        batch.update(postRef, {
          commentsCount: post.commentsCount + 1,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast('Reply posted');
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `communityPosts/${post.id}/comments/${commentId}`);
      }
    },
    [isCloudActive, user, cloudProfile, showToast]
  );

  // Sync user's liked status on cloud posts once
  useEffect(() => {
    if (!isCloudActive || !user || cloudPosts.length === 0) return;
    let cancelled = false;
    (async () => {
      const result: Record<string, boolean> = {};
      await Promise.all(
        cloudPosts.slice(0, 20).map(async (p) => {
          try {
            const snap = await getDoc(doc(db, 'communityPosts', p.id, 'likes', user.uid));
            if (snap.exists()) result[p.id] = true;
          } catch {
            // Skip silently if unreachable
          }
        })
      );
      if (!cancelled) setLikedPostIds(result);
    })();
    return () => {
      cancelled = true;
    };
  }, [isCloudActive, user?.uid, cloudPosts.length]);

  const mergedLikedPostIds = useMemo(
    () => ({ ...guestState.likedPosts, ...likedPostIds }),
    [guestState.likedPosts, likedPostIds]
  );

  const profile: UserProfile = cloudProfile || {
    uid: 'guest',
    displayName: guestState.displayName || 'Campus Learner',
    email: 'Guest preview mode',
    roleTitle: guestState.roleTitle ?? 'AI Business Track',
    track: guestState.track || 'AI Strategy',
    weeklyGoalMinutes: guestState.weeklyGoalMinutes || 120,
    streakDays: 0,
    totalXp,
    theme,
  };

  return {
    authReady,
    user,
    isCloudActive,
    isEmailUnverified,
    authError,
    isSigningIn,
    profile,
    progress,
    notes,
    bookmarks,
    rsvps,
    certificates,
    quizAttempts,
    communityPosts,
    likedPostIds: mergedLikedPostIds,
    theme,
    toast,
    showToast,
    completedLessonsCount,
    totalLessonsCount,
    totalLearningMinutes,
    totalXp,
    getProgramProgress,
    handleSignIn,
    handleEmailSignUp,
    handleEmailSignIn,
    handleResendVerification,
    handleRefreshEmailVerification,
    handleResetPassword,
    handleSignOut,
    toggleTheme,
    updateUserProfile,
    toggleLessonComplete,
    saveExerciseResponse,
    submitQuizAttempt,
    issueVerifiedCertificate,
    addNote,
    deleteNote,
    toggleBookmark,
    toggleEventRsvp,
    createCommunityPost,
    togglePostLike,
    loadComments,
    addComment,
  };
}
