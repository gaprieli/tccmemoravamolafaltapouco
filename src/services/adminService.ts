import { collection, doc, onSnapshot, serverTimestamp, updateDoc, type Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Company, CompanyStatus, UserProfile } from '../types';

export function subscribeUsers(onData: (users: UserProfile[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'users'), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ uid: item.id, ...item.data() } as UserProfile)));
  }, onError);
}

export function subscribeCompanies(onData: (companies: Company[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'companies'), (snapshot) => {
    onData(snapshot.docs.map((item) => ({ uid: item.id, ...item.data() } as Company)));
  }, onError);
}

export async function setUserBlocked(uid: string, blocked: boolean): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { status: blocked ? 'blocked' : 'active', updatedAt: serverTimestamp() });
}

export async function setCompanyStatus(uid: string, status: CompanyStatus): Promise<void> {
  await updateDoc(doc(db, 'companies', uid), { status, updatedAt: serverTimestamp() });
}
