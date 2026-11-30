import {
  addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc,
  updateDoc, where, type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { Memory, MemoryInput, ModerationStatus, UserProfile } from '../types';
import { getBlockedWords, containsBlockedWord } from './moderationService';

function mapMemory(id: string, data: Record<string, unknown>): Memory {
  const memory = { coverColor: '#A9B99A', coverEmojis: [], coverStickerUrls: [], coverStickers: [], ...data, id } as unknown as Memory;
  if (!memory.coverStickers.length) memory.coverStickers = [
    ...(memory.coverEmojis ?? []).map((url, index) => ({ id: `emoji-${index}`, url, kind: 'emoji' as const, x: .24 + (index % 3) * .27, y: .18 + (index % 4) * .19, z: index })),
    ...(memory.coverStickerUrls ?? []).map((url, index) => ({ id: `sticker-${index}`, url, kind: 'image' as const, x: .24 + (index % 3) * .27, y: .28 + (index % 4) * .19, z: index + 20 })),
  ];
  return memory;
}

function newestFirst(memories: Memory[]): Memory[] {
  return memories.sort((a, b) => b.travelDate.localeCompare(a.travelDate));
}

export function subscribeUserMemories(
  userId: string,
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(query(collection(db, 'memories'), where('userId', '==', userId)), (snapshot) => {
    onData(newestFirst(snapshot.docs.map((item) => mapMemory(item.id, item.data()))));
  }, onError);
}

export function subscribePlaceMemories(
  placeId: string,
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const memoriesQuery = query(
    collection(db, 'memories'),
    where('placeId', '==', placeId),
    where('moderationStatus', '==', 'approved'),
  );
  return onSnapshot(memoriesQuery, (snapshot) => {
    onData(newestFirst(snapshot.docs.map((item) => mapMemory(item.id, item.data()))));
  }, onError);
}

export function subscribeAllMemories(
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'memories'), (snapshot) => {
    onData(newestFirst(snapshot.docs.map((item) => mapMemory(item.id, item.data()))));
  }, onError);
}

export function subscribeFeedMemories(
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'memories'), where('moderationStatus', '==', 'approved')),
    (snapshot) => {
      onData(newestFirst(snapshot.docs.map((item) => mapMemory(item.id, item.data()))));
    },
    onError,
  );
}

export function subscribePopularMemories(
  onData: (memories: Memory[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  let likeUnsubscribes: Unsubscribe[] = [];
  let memories: Memory[] = [];
  const likeCounts = new Map<string, number>();
  const publish = () => onData([...memories].sort((a, b) => (likeCounts.get(b.id) ?? 0) - (likeCounts.get(a.id) ?? 0)).slice(0, 10));
  const unsubscribeMemories = onSnapshot(query(collection(db, 'memories'), where('moderationStatus', '==', 'approved')), (snapshot) => {
    likeUnsubscribes.forEach((unsubscribe) => unsubscribe());
    memories = snapshot.docs.map((item) => mapMemory(item.id, item.data()));
    likeCounts.clear();
    likeUnsubscribes = memories.map((memory) => onSnapshot(collection(db, 'memories', memory.id, 'likes'), (likesSnapshot) => {
      likeCounts.set(memory.id, likesSnapshot.size);
      publish();
    }, onError));
    publish();
  }, onError);
  return () => { unsubscribeMemories(); likeUnsubscribes.forEach((unsubscribe) => unsubscribe()); };
}

export async function getMemory(memoryId: string): Promise<Memory | null> {
  const snapshot = await getDoc(doc(db, 'memories', memoryId));
  return snapshot.exists() ? mapMemory(snapshot.id, snapshot.data()) : null;
}

export async function createMemory(author: Pick<UserProfile, 'uid' | 'name' | 'username' | 'photoUrl'>, input: MemoryInput): Promise<string> {
  const blocked = containsBlockedWord(`${input.title} ${input.story} ${input.learnings ?? ''}`, await getBlockedWords());
  if (blocked) throw new Error(`A publicação contém um termo bloqueado: "${blocked}". Revise o texto.`);
  const reference = await addDoc(collection(db, 'memories'), {
    ...input, userId: author.uid, authorName: author.name, authorUsername: author.username, authorPhotoUrl: author.photoUrl, moderationStatus: 'approved',
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  });
  return reference.id;
}

export async function updateMemory(memoryId: string, input: MemoryInput): Promise<void> {
  await updateDoc(doc(db, 'memories', memoryId), { ...input, updatedAt: serverTimestamp() });
}

export async function setMemoryModeration(memoryId: string, status: ModerationStatus): Promise<void> {
  await updateDoc(doc(db, 'memories', memoryId), { moderationStatus: status, updatedAt: serverTimestamp() });
}

export async function removeMemory(memoryId: string): Promise<void> { await deleteDoc(doc(db, 'memories', memoryId)); }


// Registra uma denúncia única por usuário e publicação.
export async function reportMemory(memoryId: string, reporterId: string, reason: string): Promise<void> {
  const reportRef = doc(db, 'memories', memoryId, 'reports', reporterId);
  const existing = await getDoc(reportRef);
  if (existing.exists()) throw new Error('Você já denunciou esta publicação.');
  await setDoc(reportRef, { reporterId, reason, createdAt: serverTimestamp() });
}
