import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  getIdToken,
  GoogleAuthProvider,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import { initializeFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalForceLongPolling: true,
    experimentalLongPollingOptions: {
      timeoutSeconds: 25,
    },
    ignoreUndefinedProperties: true,
  },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signUpWithEmail(email: string, password: string, displayName?: string) {
  const cleanEmail = email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  if (displayName?.trim()) {
    try {
      await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 100) });
    } catch {
      // Non-fatal profile name update
    }
  }
  await sendEmailVerification(cred.user);
  return cred;
}

export async function signInWithEmail(email: string, password: string) {
  const cleanEmail = email.trim().toLowerCase();
  return signInWithEmailAndPassword(auth, cleanEmail, password);
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) {
    throw new Error('No signed-in user to verify.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function resetPasswordByEmail(email: string) {
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function reloadAuthUser() {
  if (!auth.currentUser) return null;
  await reload(auth.currentUser);
  if (auth.currentUser.emailVerified) {
    await getIdToken(auth.currentUser, true);
  }
  return auth.currentUser;
}

export async function updateAuthDisplayName(displayName: string) {
  if (!auth.currentUser) return;
  try {
    await updateProfile(auth.currentUser, { displayName: displayName.trim().slice(0, 100) });
  } catch {
    // Non-fatal auth displayName sync
  }
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}

export async function testConnection(): Promise<boolean> {
  // No-op: avoid firing an unconditional permission-denied probe against /test/connection
  // under default-deny Firestore rules on every page load.
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  throw new Error(JSON.stringify(errInfo));
}
