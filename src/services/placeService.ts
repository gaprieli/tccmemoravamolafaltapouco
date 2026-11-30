import {
  addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, query, serverTimestamp,
  updateDoc, where, type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type { CompanyStatus, Place, PlaceInput, PlaceStatus } from '../types';
import { buildSearchTerms } from '../utils/search';

function mapPlace(id: string, data: Record<string, unknown>): Place {
  return { id, ...data } as Place;
}

export function subscribeApprovedPlaces(
  onData: (places: Place[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(query(collection(db, 'places'), where('status', '==', 'approved')), (snapshot) => {
    onData(snapshot.docs.map((item) => mapPlace(item.id, item.data())).sort((a, b) => a.name.localeCompare(b.name)));
  }, onError);
}

export function subscribeCompanyPlaces(
  companyId: string,
  onData: (places: Place[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(query(collection(db, 'places'), where('companyId', '==', companyId)), (snapshot) => {
    onData(snapshot.docs.map((item) => mapPlace(item.id, item.data())));
  }, onError);
}

export function subscribeAllPlaces(
  onData: (places: Place[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db, 'places'), (snapshot) => {
    onData(snapshot.docs.map((item) => mapPlace(item.id, item.data())));
  }, onError);
}

export async function getPlace(placeId: string): Promise<Place | null> {
  const snapshot = await getDoc(doc(db, 'places', placeId));
  return snapshot.exists() ? mapPlace(snapshot.id, snapshot.data()) : null;
}

export async function createPlace(
  companyId: string,
  companyName: string,
  _companyStatus: CompanyStatus,
  input: PlaceInput,
): Promise<string> {
  const reference = await addDoc(collection(db, 'places'), {
    ...input,
    companyId,
    companyName,
    searchTerms: buildSearchTerms(input.name, input.city, input.state, input.country, input.location),
    status: 'approved',
    averageRating: 0,
    ratingCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return reference.id;
}

export async function updatePlace(placeId: string, input: PlaceInput): Promise<void> {
  await updateDoc(doc(db, 'places', placeId), {
    ...input,
    searchTerms: buildSearchTerms(input.name, input.city, input.state, input.country, input.location),
    updatedAt: serverTimestamp(),
  });
}

export async function setPlaceStatus(placeId: string, status: PlaceStatus): Promise<void> {
  await updateDoc(doc(db, 'places', placeId), { status, updatedAt: serverTimestamp() });
}

export async function removePlace(placeId: string): Promise<void> { await deleteDoc(doc(db, 'places', placeId)); }
