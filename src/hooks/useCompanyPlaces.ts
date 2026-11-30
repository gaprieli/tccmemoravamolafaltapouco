import { useEffect, useState } from 'react';
import { subscribeCompanyPlaces } from '../services/placeService';
import type { Place } from '../types';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function useCompanyPlaces(companyId?: string) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(Boolean(companyId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!companyId) { setLoading(false); return; }
    return subscribeCompanyPlaces(companyId, (items) => {
      setPlaces(items); setLoading(false); setError(null);
    }, (subscriptionError) => {
      setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
    });
  }, [companyId]);

  return { places, loading, error };
}
