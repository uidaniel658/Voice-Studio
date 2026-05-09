import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
} from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env["EXPO_PUBLIC_FIREBASE_API_KEY"] ?? "placeholder",
  authDomain: process.env["EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN"] ?? "placeholder.firebaseapp.com",
  projectId: process.env["EXPO_PUBLIC_FIREBASE_PROJECT_ID"] ?? "placeholder",
  storageBucket: process.env["EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET"] ?? "placeholder.appspot.com",
  messagingSenderId: process.env["EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"] ?? "000000000000",
  appId: process.env["EXPO_PUBLIC_FIREBASE_APP_ID"] ?? "1:000000000000:web:placeholder",
  measurementId: process.env["EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID"],
};

// Guard: Firebase throws at module level if config is missing — use fallback values
// so initialization always succeeds; actual operations will fail gracefully later.
let firebaseApp = getApps().length ? getApp() : null;
try {
  if (!firebaseApp) firebaseApp = initializeApp(firebaseConfig);
} catch (e) {
  console.warn("[Firebase] Initialization failed:", e);
  firebaseApp = getApps().length ? getApp() : initializeApp({ ...firebaseConfig, apiKey: "placeholder-fallback" });
}
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);

// ─── Auth ─────────────────────────────────────────────────────────────────────

export async function firebaseSignIn(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export async function firebaseSignUp(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export async function firebaseSignOut() {
  return signOut(auth);
}

export function onFirebaseAuthChange(cb: (user: FirebaseUser | null) => void) {
  return onAuthStateChanged(auth, cb);
}

// ─── Studios ─────────────────────────────────────────────────────────────────

export async function saveStudioToFirebase(studio: Record<string, unknown>) {
  const ref = doc(db, "studios", studio["id"] as string);
  await setDoc(ref, { ...studio, updatedAt: serverTimestamp() }, { merge: true });
}

export async function getStudioFromFirebase(studioId: string) {
  const snap = await getDoc(doc(db, "studios", studioId));
  return snap.exists() ? snap.data() : null;
}

export async function getUserStudiosFromFirebase(userId: string) {
  const q = query(
    collection(db, "studios"),
    where("directorId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

export async function getJoinedStudiosFromFirebase(userId: string) {
  const q = query(
    collection(db, "studios"),
    where("actorIds", "array-contains", userId)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}

export function subscribeToStudio(
  studioId: string,
  cb: (data: Record<string, unknown> | null) => void
): Unsubscribe {
  return onSnapshot(doc(db, "studios", studioId), (snap) => {
    cb(snap.exists() ? (snap.data() as Record<string, unknown>) : null);
  });
}

// ─── Chat Messages ────────────────────────────────────────────────────────────

export async function sendChatMessageToFirebase(
  studioId: string,
  message: Record<string, unknown>
) {
  const ref = doc(collection(db, "studios", studioId, "messages"));
  await setDoc(ref, { ...message, timestamp: serverTimestamp() });
}

export function subscribeToMessages(
  studioId: string,
  cb: (messages: Record<string, unknown>[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "studios", studioId, "messages"),
    orderBy("timestamp", "asc")
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

// ─── Audio / File Storage ────────────────────────────────────────────────────

export async function uploadAudioToStorage(
  studioId: string,
  clipId: string,
  blob: Blob
): Promise<string> {
  const storageRef = ref(storage, `studios/${studioId}/audio/${clipId}.webm`);
  await uploadBytes(storageRef, blob, { contentType: "audio/webm" });
  return getDownloadURL(storageRef);
}

export async function uploadVideoToStorage(
  studioId: string,
  blob: Blob
): Promise<string> {
  const storageRef = ref(storage, `studios/${studioId}/video/source.mp4`);
  await uploadBytes(storageRef, blob, { contentType: "video/mp4" });
  return getDownloadURL(storageRef);
}

export async function deleteAudioFromStorage(studioId: string, clipId: string) {
  const storageRef = ref(storage, `studios/${studioId}/audio/${clipId}.webm`);
  await deleteObject(storageRef);
}

// ─── Studio Playback State ────────────────────────────────────────────────────

export async function updatePlaybackState(
  studioId: string,
  state: { isPlaying: boolean; currentTime: number; updatedBy: string }
) {
  await updateDoc(doc(db, "studios", studioId), {
    playbackState: state,
    updatedAt: serverTimestamp(),
  });
}

export async function updateActorMicState(
  studioId: string,
  actorId: string,
  micEnabled: boolean
) {
  await updateDoc(doc(db, "studios", studioId), {
    [`actorMicStates.${actorId}`]: micEnabled,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteStudioFromFirebase(studioId: string) {
  await deleteDoc(doc(db, "studios", studioId));
}
