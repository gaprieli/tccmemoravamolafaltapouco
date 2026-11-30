import { useEffect, useState } from 'react';
import { subscribePublicProfiles } from '../services/userService';
import type { PublicProfile } from '../types';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function usePublicProfiles() {
  const [profiles, setProfiles] = useState<PublicProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribePublicProfiles((items) => {
    setProfiles(items); setLoading(false); setError(null);
  }, (subscriptionError) => {
    setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
  }), []);

  return { profiles, loading, error };
}