import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { Invoice, InvoiceStatus } from '../types/invoice';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return firebaseSignOut(auth);
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').slice(0, max);
}

function sanitizeInvoiceForFirestore(invoice: Invoice, userId: string, isCreate: boolean) {
  const safeItems = invoice.items.slice(0, 50).map((item, idx) => ({
    id: clampStr(item.id || `item-${idx}`, 64),
    description: clampStr(item.description || 'Service', 300),
    quantity: Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0,
    rate: Number.isFinite(item.rate) ? Math.max(0, item.rate) : 0,
  }));

  const basePayload = {
    userId: clampStr(userId, 128),
    invoiceNumber: clampStr(invoice.invoiceNumber || 'INV-001', 40),
    status: invoice.status,
    language: invoice.language,
    countryCode: clampStr(invoice.countryCode || 'US', 16),
    currency: clampStr(invoice.currency || 'USD', 10),
    issueDate: clampStr(invoice.issueDate, 20),
    dueDate: clampStr(invoice.dueDate, 20),
    senderName: clampStr(invoice.senderName, 120),
    senderEmail: clampStr(invoice.senderEmail, 160),
    senderPhone: clampStr(invoice.senderPhone, 50),
    senderAddress: clampStr(invoice.senderAddress, 300),
    senderTaxId: clampStr(invoice.senderTaxId, 60),
    clientName: clampStr(invoice.clientName || 'Client', 120),
    clientCompany: clampStr(invoice.clientCompany, 120),
    clientEmail: clampStr(invoice.clientEmail, 160),
    clientAddress: clampStr(invoice.clientAddress, 300),
    discountType: invoice.discountType,
    discountValue: Number.isFinite(invoice.discountValue) ? Math.max(0, invoice.discountValue) : 0,
    taxRate: Number.isFinite(invoice.taxRate) ? Math.min(100, Math.max(0, invoice.taxRate)) : 0,
    taxLabel: clampStr(invoice.taxLabel || '', 40),
    notes: clampStr(invoice.notes, 1000),
    paymentTerms: clampStr(invoice.paymentTerms, 400),
    accentColor: clampStr(invoice.accentColor || '#0f172a', 20),
    items: safeItems.length > 0 ? safeItems : [{ id: 'item-0', description: 'Service', quantity: 1, rate: 0 }],
    updatedAt: serverTimestamp(),
  };

  if (isCreate) {
    return {
      ...basePayload,
      createdAt: serverTimestamp(),
    };
  }
  return basePayload;
}

export async function loadUserInvoices(userId: string): Promise<Invoice[]> {
  const colPath = `users/${userId}/invoices`;
  try {
    const q = query(
      collection(db, colPath),
      where('userId', '==', userId),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdTs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
      return {
        id: d.id,
        userId: data.userId,
        invoiceNumber: data.invoiceNumber ?? '',
        status: data.status ?? 'draft',
        language: data.language ?? 'en',
        countryCode: data.countryCode ?? undefined,
        currency: data.currency ?? 'USD',
        issueDate: data.issueDate ?? '',
        dueDate: data.dueDate ?? '',
        senderName: data.senderName ?? '',
        senderEmail: data.senderEmail ?? '',
        senderPhone: data.senderPhone ?? '',
        senderAddress: data.senderAddress ?? '',
        senderTaxId: data.senderTaxId ?? '',
        clientName: data.clientName ?? '',
        clientCompany: data.clientCompany ?? '',
        clientEmail: data.clientEmail ?? '',
        clientAddress: data.clientAddress ?? '',
        discountType: data.discountType ?? 'percent',
        discountValue: typeof data.discountValue === 'number' ? data.discountValue : 0,
        taxRate: typeof data.taxRate === 'number' ? data.taxRate : 0,
        taxLabel: data.taxLabel ?? undefined,
        notes: data.notes ?? '',
        paymentTerms: data.paymentTerms ?? '',
        accentColor: data.accentColor ?? '#0f172a',
        items: Array.isArray(data.items) ? data.items : [],
        createdAtMs: createdTs,
        updatedAtMs: updatedTs,
      } as Invoice;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveUserInvoice(
  userId: string,
  invoice: Invoice,
  isNew: boolean
): Promise<void> {
  const safeId = invoice.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `inv-${Date.now()}`;
  const docPath = `users/${userId}/invoices/${safeId}`;
  const docRef = doc(db, `users/${userId}/invoices`, safeId);
  try {
    if (isNew) {
      await setDoc(docRef, sanitizeInvoiceForFirestore(invoice, userId, true));
    } else {
      const payload = sanitizeInvoiceForFirestore(invoice, userId, false);
      const { userId: _omit, ...updateFields } = payload;
      await updateDoc(docRef, updateFields);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, docPath);
  }
}

export async function updateUserInvoiceStatus(
  userId: string,
  invoiceId: string,
  status: InvoiceStatus
): Promise<void> {
  const safeId = invoiceId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const docPath = `users/${userId}/invoices/${safeId}`;
  const docRef = doc(db, `users/${userId}/invoices`, safeId);
  try {
    await updateDoc(docRef, {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteUserInvoice(userId: string, invoiceId: string): Promise<void> {
  const safeId = invoiceId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const docPath = `users/${userId}/invoices/${safeId}`;
  const docRef = doc(db, `users/${userId}/invoices`, safeId);
  try {
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
