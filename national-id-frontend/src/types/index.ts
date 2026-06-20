export type VerificationStatus = 'active' | 'suspended' | 'expired' | 'revoked';
export type Gender = 'male' | 'female' | 'other';

export interface CitizenAddress {
  kebele?: string;
  woreda?: string;
  zone?: string;
  region?: string;
  specificAddress?: string;
}

export interface Citizen {
  _id: string;
  faydaId: string;
  fnNumber: string;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  nationality?: string;
  address?: CitizenAddress;
  phone?: string;
  email?: string;
  photo?: string;
  verificationStatus: VerificationStatus;
  issuedAt?: string;
  expiresAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CitizenInput {
  faydaId: string;
  fnNumber: string;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  nationality?: string;
  address?: CitizenAddress;
  phone?: string;
  email?: string;
  photo?: string;
  verificationStatus?: VerificationStatus;
  issuedAt?: string;
  expiresAt?: string;
}

export interface CitizenUpdateInput {
  fullName?: string;
  dateOfBirth?: string;
  gender?: Gender;
  nationality?: string;
  address?: CitizenAddress;
  phone?: string;
  email?: string;
  photo?: string;
  verificationStatus?: VerificationStatus;
  issuedAt?: string;
  expiresAt?: string;
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ApiListResponse<T> {
  success: boolean;
  data: T[];
  pagination?: Pagination;
  message?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface QrData {
  faydaId: string;
  fullName: string;
  payload: string;
  qrDataUrl: string;
}

export interface AppConfig {
  apiBaseUrl: string;
  apiKey: string;
}
