import { collection, doc, getDoc, getDocs, limit, query, runTransaction, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { PublicProfile } from '../types';

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase().replace(/^@+/, '').normalize('NFC').replace(/[^\p{L}\p{N}._]/gu, '');
}

export function usernameValidationError(value: string): string | null {
  const username = normalizeUsername(value);
  if (username.length < 3) return 'Use pelo menos 3 caracteres.';
  if (username.length > 20) return 'Use no máximo 20 caracteres.';
  if (!/^[\p{L}\p{N}][\p{L}\p{N}._]*[\p{L}\p{N}]$/u.test(username)) return 'Use letras (com ou sem acento), números, ponto ou sublinhado.';
  return null;
}

export async function isUsernameAvailable(value: string, ownerId?: string): Promise<boolean> {
  const username = normalizeUsername(value);
  if (usernameValidationError(username)) return false;
  const snapshot = await getDoc(doc(db, 'usernames', username));
  return !snapshot.exists() || snapshot.data().uid === ownerId;
}

export async function findUsersByUsername(value: string): Promise<PublicProfile[]> {
  const term = normalizeUsername(value);
  if (!term) return [];
  const snapshot = await getDocs(query(collection(db, 'publicProfiles'), where('username', '>=', term), where('username', '<=', `${term}\uf8ff`), limit(6)));
  const usernameMatches = snapshot.docs.map((item) => ({ uid: item.id, ...item.data() } as PublicProfile));
  if (usernameMatches.length >= 6) return usernameMatches;
  const profiles = await getDocs(collection(db, 'publicProfiles'));
  const matches = profiles.docs
    .map((item) => ({ uid: item.id, ...item.data() } as PublicProfile))
    .filter((profile) => normalizeUsername(profile.name).startsWith(term) && !usernameMatches.some((match) => match.uid === profile.uid));
  return [...usernameMatches, ...matches].slice(0, 6);
}

export async function ensureUsername(uid: string, role: 'user' | 'company'): Promise<string> {
  const userRef = doc(db, 'users', uid);
  const existing = await getDoc(userRef);
  const current = existing.data()?.username as string | undefined;
  if (current) {
    await setDoc(doc(db, 'publicProfiles', uid), { uid, username: current, name: existing.data()?.name ?? current, photoUrl: existing.data()?.photoUrl ?? '', bio: existing.data()?.bio ?? '', role }, { merge: true });
    if (role === 'company') await updateDoc(doc(db, 'companies', uid), { username: current });
    return current;
  }
  const base = `${role === 'company' ? 'empresa' : 'viajante'}_${uid.slice(0, 8).toLowerCase()}`;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = attempt ? `${base}${Math.floor(100 + Math.random() * 900)}` : base;
    try {
      await runTransaction(db, async (transaction) => {
        const usernameRef = doc(db, 'usernames', candidate);
        if ((await transaction.get(usernameRef)).exists()) throw new Error('username-taken');
        transaction.set(usernameRef, { uid, role });
        transaction.update(userRef, { username: candidate });
        if (role === 'company') transaction.update(doc(db, 'companies', uid), { username: candidate });
        transaction.set(doc(db, 'publicProfiles', uid), { uid, username: candidate, name: existing.data()?.name ?? candidate, photoUrl: existing.data()?.photoUrl ?? '', bio: existing.data()?.bio ?? '', role }, { merge: true });
      });
      return candidate;
    } catch (error) {
      if (!(error instanceof Error) || error.message !== 'username-taken') throw error;
    }
  }
  throw new Error('Não foi possível gerar um nome de usuário.');
}
