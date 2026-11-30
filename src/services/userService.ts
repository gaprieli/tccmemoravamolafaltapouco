import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, serverTimestamp, updateDoc, where, writeBatch, type Unsubscribe } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../config/firebase';
import type { AppAccount, Company, UserProfile } from '../types';
import { ensureUsername, normalizeUsername } from './usernameService';

export async function getAccount(uid: string): Promise<AppAccount | null> {
  const userSnapshot = await getDoc(doc(db, 'users', uid));
  if (!userSnapshot.exists()) return null;
  const rawProfile = { uid, ...userSnapshot.data() } as UserProfile;
  const username = rawProfile.username || await ensureUsername(uid, rawProfile.role === 'company' ? 'company' : 'user');
  const profile = { ...rawProfile, username };
  if (profile.role !== 'company') return profile;
  const companySnapshot = await getDoc(doc(db, 'companies', uid));
  const company = companySnapshot.exists()
    ? ({ uid, ...companySnapshot.data() } as Company)
    : null;
  return { ...profile, company };
}

export async function updateTravelerProfile(
  uid: string,
  values: Pick<UserProfile, 'name' | 'username' | 'bio' | 'birthDate' | 'photoUrl'>,
): Promise<void> {
  await updateUsernameAndProfile(uid, values.username, (batch) => {
    batch.update(doc(db, 'users', uid), { name: values.name, username: values.username, bio: values.bio, birthDate: values.birthDate, photoUrl: values.photoUrl, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'publicProfiles', uid), { uid, name: values.name, username: values.username, bio: values.bio, photoUrl: values.photoUrl, role: 'user' }, { merge: true });
  });
}

export async function updateCompanyProfile(
  uid: string,
  values: Pick<Company, 'name' | 'username' | 'cnpj' | 'phone' | 'address'> & { photoUrl: string },
): Promise<void> {
  const { photoUrl, ...companyValues } = values;
  await updateUsernameAndProfile(uid, values.username, (batch) => {
    batch.update(doc(db, 'companies', uid), { ...companyValues, updatedAt: serverTimestamp() });
    batch.update(doc(db, 'users', uid), { name: values.name, username: values.username, photoUrl, updatedAt: serverTimestamp() });
    batch.set(doc(db, 'publicProfiles', uid), { uid, name: values.name, username: values.username, photoUrl, role: 'company' }, { merge: true });
  });
}

async function updateUsernameAndProfile(uid: string, usernameValue: string, updateProfile: (batch: ReturnType<typeof writeBatch>) => void): Promise<void> {
  const username = normalizeUsername(usernameValue);
  const userSnapshot = await getDoc(doc(db, 'users', uid));
  const previousUsername = normalizeUsername((userSnapshot.data()?.username as string | undefined) ?? '');
  const batch = writeBatch(db);
  if (username !== previousUsername) {
    const previousUsernameSnapshot = previousUsername ? await getDoc(doc(db, 'usernames', previousUsername)) : null;
    if (previousUsernameSnapshot?.exists() && previousUsernameSnapshot.data().uid === uid) batch.delete(previousUsernameSnapshot.ref);
    const usernameSnapshot = await getDoc(doc(db, 'usernames', username));
    if (usernameSnapshot.exists() && usernameSnapshot.data().uid !== uid) throw new Error('Nome de usuário indisponível.');
    if (!usernameSnapshot.exists()) batch.set(doc(db, 'usernames', username), { uid, role: userSnapshot.data()?.role });
  }
  updateProfile(batch);
  await batch.commit();
  const email = userSnapshot.data()?.email as string | undefined;
  if (email) await AsyncStorage.setItem(`memora-login:${username}`, email.toLowerCase());
}

export async function getPublicProfile(uid: string) {
  const snapshot = await getDoc(doc(db, 'publicProfiles', uid));
  return snapshot.exists() ? snapshot.data() as import('../types').PublicProfile : null;
}

export function subscribePublicProfiles(
  onData: (profiles: import('../types').PublicProfile[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'publicProfiles'), (snapshot) => {
    onData(snapshot.docs.map((item) => item.data() as import('../types').PublicProfile));
  }, onError);
}

export async function deleteOwnedMemories(uid: string): Promise<void> {
  const snapshot = await getDocs(query(collection(db, 'memories'), where('userId', '==', uid)));
  await Promise.all(snapshot.docs.map((memoryDoc) => deleteDoc(memoryDoc.ref)));
}
