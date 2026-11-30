import { useEffect, useState } from 'react';
import { subscribeFeedMemories, subscribePopularMemories, subscribeUserMemories } from '../services/memoryService';
import type { Memory } from '../types';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function useUserMemories(userId?: string) {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    return subscribeUserMemories(userId, (items) => {
      setMemories(items); setLoading(false); setError(null);
    }, (subscriptionError) => {
      setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
    });
  }, [userId]);

  return { memories, loading, error };
}

export function useFeedMemories() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeFeedMemories((items) => {
    setMemories(items); setLoading(false); setError(null);
  }, (subscriptionError) => {
    setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
  }), []);

  return { memories, loading, error };
}

export function usePopularMemories() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribePopularMemories((items) => {
    setMemories(items); setLoading(false); setError(null);
  }, (subscriptionError) => {
    setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
  }), []);

  return { memories, loading, error };
}
