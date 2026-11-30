import { addDoc, collection, deleteDoc, doc, getDocs, onSnapshot, serverTimestamp, type Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';

export interface BlockedWord { id: string; word: string; }
export function subscribeBlockedWords(onData: (words: BlockedWord[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'blockedWords'), (snapshot) => onData(snapshot.docs.map((item) => ({ id: item.id, word: String(item.data().word ?? '') }))), onError);
}
export async function getBlockedWords(): Promise<string[]> {
  const snapshot = await getDocs(collection(db, 'blockedWords'));
  return snapshot.docs.map((item) => String(item.data().word ?? '')).filter(Boolean);
}
export async function addBlockedWord(word: string): Promise<void> {
  const normalized = word.trim().toLocaleLowerCase('pt-BR');
  if (normalized.length < 2) throw new Error('Digite uma palavra com pelo menos 2 caracteres.');
  const current = await getDocs(collection(db, 'blockedWords'));
  if (current.docs.some((item) => String(item.data().word).toLocaleLowerCase('pt-BR') === normalized)) throw new Error('Essa palavra já está cadastrada.');
  await addDoc(collection(db, 'blockedWords'), { word: normalized, createdAt: serverTimestamp() });
}
export async function removeBlockedWord(id: string): Promise<void> { await deleteDoc(doc(db, 'blockedWords', id)); }
export async function countMemoryReports(memoryId: string): Promise<number> {
  const snapshot = await getDocs(collection(db, 'memories', memoryId, 'reports'));
  return snapshot.size;
}
export function containsBlockedWord(text: string, words: string[]): string | null {
  const normalized = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
  return words.find((word) => {
    const clean = word.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
    return clean && new RegExp(`(^|[^a-z0-9])${clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i').test(normalized);
  }) ?? null;
}
