import { useEffect, useMemo, useState } from 'react';
import { usePublicProfiles } from './usePublicProfiles';
import { subscribeFollowerIds, subscribeFollowingIds } from '../services/socialService';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function useProfileConnections(userId?: string) {
  const { profiles } = usePublicProfiles();
  const [followerIds, setFollowerIds] = useState<string[]>([]);
  const [followingIds, setFollowingIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(Boolean(userId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    let loaded = 0;
    const markLoaded = () => { loaded += 1; if (loaded === 2) setLoading(false); };
    const onError = (subscriptionError: Error) => { setError(friendlyFirebaseError(subscriptionError)); setLoading(false); };
    const unsubscribeFollowers = subscribeFollowerIds(userId, (ids) => { setFollowerIds(ids); setError(null); markLoaded(); }, onError);
    const unsubscribeFollowing = subscribeFollowingIds(userId, (ids) => { setFollowingIds(ids); setError(null); markLoaded(); }, onError);
    return () => { unsubscribeFollowers(); unsubscribeFollowing(); };
  }, [userId]);

  const findProfiles = (ids: string[]) => ids.map((id) => profiles.find((profile) => profile.uid === id)).filter((profile) => profile !== undefined);
  const followers = useMemo(() => findProfiles(followerIds), [followerIds, profiles]);
  const following = useMemo(() => findProfiles(followingIds), [followingIds, profiles]);
  return { followers, following, followerCount: followerIds.length, followingCount: followingIds.length, loading, error };
}