import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  InvestigativeDossierDoc,
  SavedDatasetDoc,
  TradeFlowRecord,
} from '../types/observatory';

interface FirebaseServices {
  app: FirebaseApp;
  db: Firestore;
  auth: Auth;
  googleProvider: GoogleAuthProvider;
}

let cachedServices: FirebaseServices | null = null;
let initAttempted = false;

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig &&
      typeof firebaseConfig.apiKey === 'string' &&
      firebaseConfig.apiKey.trim().length > 0 &&
      typeof firebaseConfig.projectId === 'string' &&
      firebaseConfig.projectId.trim().length > 0,
  );
}

function getFirebaseServices(): FirebaseServices | null {
  if (cachedServices) return cachedServices;
  if (initAttempted) return null;
  initAttempted = true;
  if (!isFirebaseConfigured()) {
    return null;
  }
  try {
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    const auth = getAuth(app);
    const googleProvider = new GoogleAuthProvider();
    cachedServices = { app, db, auth, googleProvider };
    return cachedServices;
  } catch {
    return null;
  }
}

function requireFirebaseServices(): FirebaseServices {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error(
      'Serviço de autenticação/nuvem (Firebase) indisponível ou não configurado neste ambiente. A leitura pública das cinco abas permanece ativa.',
    );
  }
  return services;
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
  path: string | null,
): never {
  const currentUser = cachedServices?.auth.currentUser;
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function subscribeAuth(callback: (user: User | null) => void) {
  const services = getFirebaseServices();
  if (!services) {
    callback(null);
    return () => {};
  }
  try {
    return onAuthStateChanged(services.auth, callback, () => {
      callback(null);
    });
  } catch {
    callback(null);
    return () => {};
  }
}

let activeSignInPromise: Promise<User | null> | null = null;

export async function signInWithGoogle(): Promise<User | null> {
  if (activeSignInPromise) {
    return activeSignInPromise;
  }
  const { auth, googleProvider } = requireFirebaseServices();
  activeSignInPromise = (async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await ensureUserProfile(result.user);
      return result.user;
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      // Usuário fechou ou cancelou a janela de login intencionalmente
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return null;
      }
      throw error;
    } finally {
      activeSignInPromise = null;
    }
  })();

  return activeSignInPromise;
}

export async function signOutUser(): Promise<void> {
  ensuredProfileUids.clear();
  const services = getFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 96);
  return cleaned || `doc_${Date.now()}`;
}

function clampString(value: string, maxLen: number): string {
  return (value || '').trim().slice(0, maxLen);
}

function getTimestampMillis(ts: unknown): number {
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts) {
    const fn = (ts as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn.call(ts);
  }
  return 0;
}

const inflightProfileByUid: Record<string, Promise<void> | undefined> = {};
const ensuredProfileUids = new Set<string>();

export async function ensureUserProfile(user: User): Promise<void> {
  const uid = user.uid;
  if (ensuredProfileUids.has(uid)) {
    return;
  }
  const existingTask = inflightProfileByUid[uid];
  if (existingTask) {
    return existingTask;
  }

  const { db } = requireFirebaseServices();
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const task = (async () => {
    try {
      // Garante que o token de autenticação (com email_verified) esteja pronto antes da gravação
      await user.getIdToken();
      const displayName = clampString(
        user.displayName || user.email?.split('@')[0] || 'Pesquisador',
        120,
      );
      const email = clampString(user.email || 'sem-email@example.com', 180);

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) {
          tx.set(ref, {
            uid,
            displayName,
            email,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(ref, {
            displayName,
            email,
            updatedAt: serverTimestamp(),
          });
        }
      });
      ensuredProfileUids.add(uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    } finally {
      delete inflightProfileByUid[uid];
    }
  })();

  inflightProfileByUid[uid] = task;
  return task;
}

export async function listUserDatasets(uid: string): Promise<SavedDatasetDoc[]> {
  const { db } = requireFirebaseServices();
  const path = `users/${uid}/datasets`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SavedDatasetDoc, 'id'>),
      }))
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserDataset(params: {
  uid: string;
  title: string;
  sourceType: SavedDatasetDoc['sourceType'];
  fileName: string;
  rowCount: number;
  totalVolumeBbl: number;
  totalValueFobUsd: number;
  periodLabel: string;
  rows: TradeFlowRecord[];
}): Promise<string> {
  const { db } = requireFirebaseServices();
  const docId = sanitizeId(`ds_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const path = `users/${params.uid}/datasets/${docId}`;
  // Limita a 100 linhas compactas (<= 120 exigido nas regras) para respeitar 1MB Firestore
  const compactRows = params.rows.slice(0, 100).map((r) => ({
    id: r.id,
    source: r.source,
    flow: r.flow,
    productId: r.productId || 'crude_oil',
    ncm: r.ncm || '27090010',
    year: r.year,
    month: r.month ?? 0,
    periodLabel: r.periodLabel,
    country: clampString(r.country, 80),
    regionId: r.regionId || 'latam_caribbean',
    corridorName: clampString(r.corridorName || '', 100),
    modalType: r.modalType || 'maritime',
    urf: clampString(r.urf, 120),
    via: clampString(r.via, 40),
    importerName: r.importerName ? clampString(r.importerName, 140) : '',
    netKg: r.netKg,
    volumeBbl: r.volumeBbl,
    volumeGasMm3: r.volumeGasMm3 ?? 0,
    fobUsd: r.fobUsd,
    fobPerBbl: r.fobPerBbl,
    fobPerTon: r.fobPerTon ?? 0,
    mappedTerminal: clampString(r.mappedTerminal, 100),
    mappedRefinery: clampString(r.mappedRefinery, 80),
    probableGrade: r.probableGrade,
    gradeConfidence: r.gradeConfidence,
    gradeRationale: clampString(r.gradeRationale, 240),
    evidenceLevel: r.evidenceLevel || 'confirmed_trade',
    sourceName: clampString(r.sourceName || '', 100),
    referenceDate: clampString(r.referenceDate || '', 40),
  }));

  try {
    await setDoc(doc(db, `users/${params.uid}/datasets`, docId), {
      ownerId: params.uid,
      title: clampString(params.title, 140) || 'Base Importada',
      sourceType: params.sourceType,
      fileName: clampString(params.fileName, 160) || 'arquivo.csv',
      rowCount: Math.max(0, Math.min(1000000, Math.round(params.rowCount))),
      totalVolumeBbl: Math.max(0, Number(params.totalVolumeBbl) || 0),
      totalValueFobUsd: Math.max(0, Number(params.totalValueFobUsd) || 0),
      periodLabel: clampString(params.periodLabel, 60),
      previewRows: compactRows,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteUserDataset(uid: string, datasetId: string): Promise<void> {
  const { db } = requireFirebaseServices();
  const path = `users/${uid}/datasets/${datasetId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/datasets`, datasetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listUserDossiers(uid: string): Promise<InvestigativeDossierDoc[]> {
  const { db } = requireFirebaseServices();
  const path = `users/${uid}/dossiers`;
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<InvestigativeDossierDoc, 'id'>),
      }))
      .sort((a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createUserDossier(params: {
  uid: string;
  title: string;
  country: string;
  importerName: string;
  urfName: string;
  probableGrade: InvestigativeDossierDoc['probableGrade'];
  targetRefinery: string;
  volumeBbl: number;
  avgFobPerBbl: number;
  notes: string;
  status?: 'draft' | 'verified';
}): Promise<string> {
  const { db } = requireFirebaseServices();
  const docId = sanitizeId(`dos_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const path = `users/${params.uid}/dossiers/${docId}`;
  try {
    await setDoc(doc(db, `users/${params.uid}/dossiers`, docId), {
      ownerId: params.uid,
      title: clampString(params.title, 140) || 'Novo Dossiê Investigativo',
      country: clampString(params.country, 80) || 'Não informado',
      importerName: clampString(params.importerName, 140),
      urfName: clampString(params.urfName, 120),
      probableGrade: params.probableGrade,
      targetRefinery: clampString(params.targetRefinery, 60),
      volumeBbl: Math.max(0, Number(params.volumeBbl) || 0),
      avgFobPerBbl: Math.max(0, Number(params.avgFobPerBbl) || 0),
      notes: clampString(params.notes, 4000),
      status: params.status === 'verified' ? 'verified' : 'draft',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserDossierStatus(
  uid: string,
  dossierId: string,
  status: 'draft' | 'verified' | 'archived',
): Promise<void> {
  const { db } = requireFirebaseServices();
  const path = `users/${uid}/dossiers/${dossierId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/dossiers`, dossierId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserDossier(uid: string, dossierId: string): Promise<void> {
  const { db } = requireFirebaseServices();
  const path = `users/${uid}/dossiers/${dossierId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/dossiers`, dossierId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
