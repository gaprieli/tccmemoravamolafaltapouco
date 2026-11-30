import { getBlockedWords, containsBlockedWord } from './moderationService';
import { addDoc, collection, deleteDoc, getDoc, onSnapshot, query, serverTimestamp, setDoc, updateDoc, doc, where, type Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';
import type { AppNotification, Comment, Memory, UserProfile } from '../types';
import { getPublicProfile } from './userService';

export function subscribeComments(memoryId: string, onData: (items: Comment[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(query(collection(db, 'comments'), where('memoryId', '==', memoryId)), (snapshot) => {
    const items = snapshot.docs.map((item) => ({ id: item.id, ...item.data() } as Comment));
    onData(items.sort((a, b) => (a.createdAt?.toMillis?.() ?? 0) - (b.createdAt?.toMillis?.() ?? 0)));
  }, onError);
}

export async function createComment(memory: Memory, author: UserProfile, text: string, parentCommentId: string | null = null): Promise<void> {
  const blocked = containsBlockedWord(text, await getBlockedWords());
  if (blocked) throw new Error(`O comentário contém um termo bloqueado: "${blocked}". Revise o texto.`);
  await addDoc(collection(db, 'comments'), { memoryId: memory.id, memoryOwnerId: memory.userId, authorId: author.uid, authorUsername: author.username, authorPhotoUrl: author.photoUrl, text: text.trim(), parentCommentId, createdAt: serverTimestamp() });
  if (memory.userId !== author.uid) await addDoc(collection(db, 'notifications'), { recipientId: memory.userId, actorId: author.uid, actorUsername: author.username, actorPhotoUrl: author.photoUrl, type: 'comment', memoryId: memory.id, message: 'comentou na sua memória', read: false, createdAt: serverTimestamp() });
}

export function subscribeCommentLikes(commentId: string, viewerId: string | undefined, onData: (count: number, liked: boolean) => void): Unsubscribe {
  return onSnapshot(collection(db, 'comments', commentId, 'likes'), (snapshot) => onData(snapshot.size, Boolean(viewerId && snapshot.docs.some((item) => item.id === viewerId))), () => onData(0, false));
}

export async function toggleCommentLike(commentId: string, userId: string, liked: boolean): Promise<void> {
  const reference = doc(db, 'comments', commentId, 'likes', userId);
  if (liked) await deleteDoc(reference); else await setDoc(reference, { userId, createdAt: serverTimestamp() });
}

export function subscribeNotifications(recipientId: string, onData: (items: AppNotification[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(query(collection(db, 'notifications'), where('recipientId', '==', recipientId)), async (snapshot) => {
    try {
      const items = await Promise.all(snapshot.docs.map(async (item) => {
        const notification = { id: item.id, ...item.data() } as AppNotification;
        const profile = await getPublicProfile(notification.actorId);
        return profile ? { ...notification, actorUsername: profile.username, actorPhotoUrl: profile.photoUrl } : notification;
      }));
      onData(items.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)));
    } catch (error) { onError(error as Error); }
  }, onError);
}

export async function markNotificationRead(id: string): Promise<void> { await updateDoc(doc(db, 'notifications', id), { read: true }); }
export async function deleteNotification(id: string): Promise<void> { await deleteDoc(doc(db, 'notifications', id)); }

export function subscribeFollowers(profileId: string, viewerId: string | undefined, onData: (count: number, following: boolean) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'users', profileId, 'followers'), (snapshot) => {
    onData(snapshot.size, Boolean(viewerId && snapshot.docs.some((item) => item.id === viewerId)));
  }, onError);
}

export function subscribeFollowerIds(profileId: string, onData: (profileIds: string[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'users', profileId, 'followers'), (snapshot) => {
    onData(snapshot.docs.map((item) => item.id));
  }, onError);
}

export function subscribeFollowingIds(userId: string, onData: (profileIds: string[]) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'publicProfiles'), async (snapshot) => {
    try {
      const checks = await Promise.all(snapshot.docs.filter((item) => item.id !== userId).map(async (item) => ({ id: item.id, follows: (await getDoc(doc(db, 'users', item.id, 'followers', userId))).exists() })));
      onData(checks.filter((item) => item.follows).map((item) => item.id));
    } catch (error) { onError(error as Error); }
  }, onError);
}

export async function toggleFollow(profileId: string, actor: UserProfile, following: boolean): Promise<void> {
  if (profileId === actor.uid) return;
  const followerRef = doc(db, 'users', profileId, 'followers', actor.uid);
  if (following) await deleteDoc(followerRef);
  else {
    await setDoc(followerRef, { followerId: actor.uid, createdAt: serverTimestamp() });
    await addDoc(collection(db, 'notifications'), { recipientId: profileId, actorId: actor.uid, actorUsername: actor.username, actorPhotoUrl: actor.photoUrl, type: 'follow', message: 'começou a seguir você', read: false, createdAt: serverTimestamp() }).catch(() => undefined);
  }
}

export function subscribeLikes(memoryId: string, viewerId: string | undefined, onData: (count: number, liked: boolean) => void, onError: (error: Error) => void): Unsubscribe {
  return onSnapshot(collection(db, 'memories', memoryId, 'likes'), (snapshot) => {
    onData(snapshot.size, Boolean(viewerId && snapshot.docs.some((item) => item.id === viewerId)));
  }, onError);
}

export async function toggleLike(memory: Memory, actor: UserProfile, liked: boolean): Promise<void> {
  const likeRef = doc(db, 'memories', memory.id, 'likes', actor.uid);
  if (liked) {
    await deleteDoc(likeRef);
    return;
  }
  await setDoc(likeRef, { userId: actor.uid, createdAt: serverTimestamp() });
  if (memory.userId !== actor.uid) await addDoc(collection(db, 'notifications'), { recipientId: memory.userId, actorId: actor.uid, actorUsername: actor.username, actorPhotoUrl: actor.photoUrl, type: 'like', memoryId: memory.id, message: 'curtiu sua memória', read: false, createdAt: serverTimestamp() }).catch(() => undefined);
}


