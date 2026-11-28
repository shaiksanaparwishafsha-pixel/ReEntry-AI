import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  type Firestore,
} from "firebase/firestore";
import appletFirebaseConfig from "../firebase-applet-config.json";
import { UserProfileDraft } from "./types";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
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

const resolvedConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || appletFirebaseConfig.apiKey || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || appletFirebaseConfig.authDomain || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || appletFirebaseConfig.projectId || "",
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || appletFirebaseConfig.storageBucket || "",
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ||
    appletFirebaseConfig.messagingSenderId ||
    "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || appletFirebaseConfig.appId || "",
  firestoreDatabaseId: appletFirebaseConfig.firestoreDatabaseId || "(default)",
};

export const isFirebaseConfigured = Boolean(
  resolvedConfig.apiKey && resolvedConfig.projectId && resolvedConfig.appId
);

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(resolvedConfig);
  authInstance = getAuth(app);
  dbInstance = getFirestore(app, resolvedConfig.firestoreDatabaseId);
}

export const auth = authInstance;
export const db = dbInstance;

async function testConnection(): Promise<void> {
  if (!dbInstance) return;
  try {
    await getDocFromServer(doc(dbInstance, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

void testConnection();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = authInstance?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatCapitalizedEmailPrefix(email: string): string {
  const prefix = email.trim().split("@")[0]?.trim() || "Member";
  return prefix.charAt(0).toUpperCase() + prefix.slice(1);
}

const POPUP_FALLBACK_CODES = new Set([
  "auth/popup-blocked",
  "auth/cancelled-popup-request",
  "auth/operation-not-supported-in-this-environment",
]);

export async function signInWithGooglePopup(): Promise<{ user: User | null; redirected: boolean }> {
  if (!authInstance) {
    throw new Error("Firebase Authentication is not configured.");
  }
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });
  try {
    const cred = await signInWithPopup(authInstance, googleProvider);
    return { user: cred.user, redirected: false };
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
    if (POPUP_FALLBACK_CODES.has(code)) {
      await signInWithRedirect(authInstance, googleProvider);
      return { user: null, redirected: true };
    }
    throw err;
  }
}

export async function resolveGoogleRedirectResult(): Promise<{
  user: User | null;
  error: unknown | null;
}> {
  if (!authInstance) return { user: null, error: null };
  try {
    const result = await getRedirectResult(authInstance);
    return { user: result?.user ?? null, error: null };
  } catch (error) {
    return { user: null, error };
  }
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  if (!authInstance) {
    throw new Error("Firebase Authentication is not configured.");
  }
  const cred = await signInWithEmailAndPassword(authInstance, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<{ user: User; verificationSent: boolean }> {
  if (!authInstance) {
    throw new Error("Firebase Authentication is not configured.");
  }
  const trimmedEmail = email.trim();
  const cred = await createUserWithEmailAndPassword(authInstance, trimmedEmail, password);

  if (!cred.user.displayName?.trim()) {
    const displayName = formatCapitalizedEmailPrefix(trimmedEmail);
    try {
      await updateProfile(cred.user, { displayName });
    } catch {
      // Non-fatal if profile displayName update fails
    }
  }

  let verificationSent = false;
  try {
    await sendEmailVerification(cred.user);
    verificationSent = true;
  } catch {
    verificationSent = false;
  }
  return { user: cred.user, verificationSent };
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function signOutWorkspace(): Promise<void> {
  if (!authInstance) return;
  await signOut(authInstance);
}

export interface SavedWorkspaceDraft {
  name?: string;
  breakDuration: string;
  breakReason: string;
  activitiesAndSkills?: string;
  targetRole: string;
  resumeBullets?: string;
  targetJobDescription?: string;
  storyNarrative?: string;
  resumeBreakEntry?: string;
}

function clampString(value: string | undefined, maxLength: number): string {
  return (value ?? "").trim().slice(0, maxLength);
}

export async function saveWorkspaceDraft(
  uid: string,
  profile: UserProfileDraft,
  extras?: { storyNarrative?: string; resumeBreakEntry?: string }
): Promise<void> {
  if (!dbInstance) {
    throw new Error("Firestore is not configured.");
  }

  const userDocPath = `users/${uid}`;
  const userDocRef = doc(dbInstance, "users", uid);

  try {
    const existingUserDoc = await getDoc(userDocRef);
    if (!existingUserDoc.exists()) {
      await setDoc(userDocRef, {
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userDocPath);
  }

  const draftPath = `users/${uid}/drafts/workspace`;
  const draftRef = doc(dbInstance, "users", uid, "drafts", "workspace");

  let existingCreatedAt: unknown = null;
  try {
    const existingDraft = await getDoc(draftRef);
    if (existingDraft.exists()) {
      existingCreatedAt = existingDraft.data().createdAt ?? null;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, draftPath);
  }

  const payload: Record<string, unknown> = {
    ownerId: uid,
    name: clampString(profile.name, 120),
    breakDuration: clampString(profile.breakDuration, 120),
    breakReason: clampString(profile.breakReason, 300),
    activitiesAndSkills: clampString(profile.activitiesAndSkills, 4000),
    targetRole: clampString(profile.targetRole, 200),
    resumeBullets: clampString(profile.resumeBullets, 8000),
    targetJobDescription: clampString(profile.targetJobDescription, 8000),
    storyNarrative: clampString(extras?.storyNarrative, 6000),
    resumeBreakEntry: clampString(extras?.resumeBreakEntry, 1000),
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(draftRef, payload);
  } catch (error) {
    handleFirestoreError(
      error,
      existingCreatedAt ? OperationType.UPDATE : OperationType.CREATE,
      draftPath
    );
  }
}

export async function loadWorkspaceDraft(uid: string): Promise<SavedWorkspaceDraft | null> {
  if (!dbInstance) return null;

  const draftPath = `users/${uid}/drafts/workspace`;
  const draftRef = doc(dbInstance, "users", uid, "drafts", "workspace");
  try {
    const snap = await getDoc(draftRef);
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      name: typeof data.name === "string" ? data.name : "",
      breakDuration: typeof data.breakDuration === "string" ? data.breakDuration : "",
      breakReason: typeof data.breakReason === "string" ? data.breakReason : "",
      activitiesAndSkills:
        typeof data.activitiesAndSkills === "string" ? data.activitiesAndSkills : "",
      targetRole: typeof data.targetRole === "string" ? data.targetRole : "",
      resumeBullets: typeof data.resumeBullets === "string" ? data.resumeBullets : "",
      targetJobDescription:
        typeof data.targetJobDescription === "string" ? data.targetJobDescription : "",
      storyNarrative: typeof data.storyNarrative === "string" ? data.storyNarrative : "",
      resumeBreakEntry: typeof data.resumeBreakEntry === "string" ? data.resumeBreakEntry : "",
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, draftPath);
  }
}
