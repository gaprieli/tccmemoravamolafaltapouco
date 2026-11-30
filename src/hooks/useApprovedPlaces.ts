import { useEffect, useState } from 'react';
import { subscribeApprovedPlaces } from '../services/placeService';
import type { Place } from '../types';
import { friendlyFirebaseError } from '../utils/firebaseErrors';

export function useApprovedPlaces() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeApprovedPlaces((items) => {
    setPlaces(items); setLoading(false); setError(null);
  }, (subscriptionError) => {
    setError(friendlyFirebaseError(subscriptionError)); setLoading(false);
  }), []);

  return { places, loading, error };
}
