import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'company' | 'admin';
export type AccountStatus = 'active' | 'blocked';
export type CompanyStatus = 'pending' | 'approved' | 'blocked';
export type PlaceStatus = 'pending' | 'approved' | 'blocked';
export type ModerationStatus = 'approved' | 'pending_review' | 'removed';
export interface CoverSticker { id: string; url: string; x: number; y: number; z: number; kind?: 'image' | 'emoji'; }

export interface UserProfile {
  uid: string; name: string; username: string; email: string; role: UserRole; status: AccountStatus;
  bio: string; birthDate: string; photoUrl: string; emailVerificationRequired?: boolean;
  createdAt?: Timestamp | null; updatedAt?: Timestamp | null;
}

export interface Company {
  uid: string; name: string; username: string; cnpj: string; email: string; phone: string; address: string;
  status: CompanyStatus; createdAt?: Timestamp | null; updatedAt?: Timestamp | null;
}

export interface Place {
  id: string; companyId: string; companyName: string; name: string; description: string;
  location: string; city: string; state: string; country?: string; searchTerms: string[]; photoUrl: string;
  status: PlaceStatus; averageRating: number; ratingCount: number;
  createdAt?: Timestamp | null; updatedAt?: Timestamp | null;
}

export interface Memory {
  id: string; userId: string; authorName: string; authorUsername: string; authorPhotoUrl: string; placeId: string; placeName: string;
  title: string; travelDate: string; story: string; rating: number; photoUrls: string[];
  mood: string; weather: string; estimatedCost: number | null;
  learnings: string; coverColor: string; coverEmojis: string[]; coverStickerUrls: string[]; coverStickers: CoverSticker[]; moderationStatus: ModerationStatus; reportCount?: number;
  createdAt?: Timestamp | null; updatedAt?: Timestamp | null;
}

export interface MemoryInput {
  placeId: string; placeName: string; title: string; travelDate: string; story: string;
  rating: number; photoUrls: string[]; mood: string; weather: string;
  estimatedCost: number | null; learnings: string;
  coverColor: string; coverEmojis: string[]; coverStickerUrls: string[]; coverStickers: CoverSticker[];
}

export interface PlaceInput {
  name: string; description: string; location: string; city: string; state: string; country: string; photoUrl: string;
}

export type AppAccount = UserProfile & { company?: Company | null };
export interface PublicProfile { uid: string; name: string; username: string; photoUrl: string; bio: string; role: UserRole; }

export interface Comment {
  id: string; memoryId: string; memoryOwnerId: string; authorId: string; authorUsername: string;
  authorPhotoUrl: string; text: string; parentCommentId?: string | null; createdAt?: Timestamp | null;
}

export interface AppNotification {
  id: string; recipientId: string; actorId: string; actorUsername: string; actorPhotoUrl: string;
  type: 'comment' | 'mention' | 'like' | 'follow'; memoryId?: string; message: string; read: boolean; createdAt?: Timestamp | null;
}
