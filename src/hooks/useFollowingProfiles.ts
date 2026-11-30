import { useEffect, useMemo, useState } from 'react';
import { usePublicProfiles } from './usePublicProfiles';
import { subscribeFollowingIds } from '../services/socialService';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function useFollowingProfiles(userId?: string) {
  const { profiles } = usePublicProfiles();
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    return subscribeFollowingIds(userId, (ids) => {
      setFollowingIds(ids); setLoading(false); setError(null);
    }, (subscriptionError) => {
      setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
    });
  }, [userId]);

  const following = useMemo(() => followingIds.map((id) => profiles.find((profile) => profile.uid === id)).filter((profile) => profile !== undefined), [followingIds, profiles]);
  return { following, followingCount: followingIds.length, loading, error };
}