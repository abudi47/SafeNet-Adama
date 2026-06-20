// ─── Auth / Officer ───────────────────────────────────────────────────────────

export type OfficerRole = 'officer' | 'investigator' | 'admin' | 'commander' | 'cso';

export interface Station {
  _id: string;
  name: string;
  stationCode: string;
  district?: string;
}

export interface Officer {
  _id: string;
  badgeNumber: string;
  fullName: string;
  email: string;
  role: OfficerRole;
  stationId: Station;
  rank?: string;
  phone?: string;
  avatar?: string;
  status: 'active' | 'inactive' | 'suspended';
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: Officer;
}

// ─── Citizen / Fayda ──────────────────────────────────────────────────────────

export interface CitizenAddress {
  kebele?: string;
  woreda?: string;
  zone?: string;
  region?: string;
  specificAddress?: string;
}

export type VerificationStatus = 'active' | 'suspended' | 'expired' | 'revoked';

export interface Citizen {
  faydaId: string;
  fnNumber: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'male' | 'female' | 'other';
  nationality: string;
  address: CitizenAddress;
  phone?: string;
  email?: string;
  photo?: string;
  verificationStatus: VerificationStatus;
  issuedAt?: string;
  expiresAt?: string;
}

export interface CriminalRecordSummary {
  found: boolean;
  wantedStatus: WantedStatus;
  fullName?: string;
}

export interface VerifyResponse {
  fayda: {
    verified: boolean;
    citizen: Citizen;
    idStatus: string;
    message: string;
  };
  criminalRecord: CriminalRecordSummary;
}

// ─── Criminal Records ─────────────────────────────────────────────────────────

export type WantedStatus = 'clear' | 'wanted' | 'missing';
export type ConvictionStatus = 'pending' | 'convicted' | 'acquitted' | 'dismissed';
export type SentenceStatus = 'pending' | 'sentenced' | 'served' | 'suspended' | 'acquitted';

export interface CriminalHistory {
  crimeType: string;
  caseId?: string;
  date?: string;
  disposition?: string;
  sentence?: string;
}

export interface CriminalRecord {
  _id: string;
  nationalId: string;
  fnNumber?: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  address?: string | CitizenAddress;
  photo?: string;
  wantedStatus: WantedStatus;
  charges: string[];
  convictionStatus: ConvictionStatus;
  sentenceStatus: SentenceStatus;
  criminalHistory: CriminalHistory[];
  offenseCount: number;
  physicalDescription?: {
    height?: string;
    weight?: string;
    distinguishingMarks?: string;
  };
  primaryCaseId?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Alerts ───────────────────────────────────────────────────────────────────

export type AlertType = 'crime' | 'missing' | 'wanted' | 'emergency';
export type AlertPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Alert {
  _id: string;
  type: AlertType;
  priority: AlertPriority;
  title: string;
  message: string;
  status: 'active' | 'resolved';
  acknowledgedBy: Array<{
    officerId: string | { _id: string; fullName?: string };
    acknowledgedAt: string;
  }>;
  requiresAcknowledgment?: boolean;
  caseId?: string | { _id: string; caseNumber?: string };
  createdBy?: string | { _id: string; fullName?: string; badgeNumber?: string };
  location?: { type: 'Point'; coordinates: [number, number] };
  createdAt: string;
  expiresAt?: string;
}

// ─── Cases ────────────────────────────────────────────────────────────────────

export type CaseStatus =
  | 'pending'
  | 'registered'
  | 'assigned'
  | 'investigating'
  | 'under_review'
  | 'pending_closure'
  | 'closed'
  | 'rejected';

export type CasePriority = 'low' | 'medium' | 'high' | 'critical';

export interface CaseLocation {
  address?: string;
  coordinates?: {
    type?: 'Point';
    coordinates?: [number, number];
  };
}

export interface CaseOfficer {
  _id: string;
  fullName: string;
  badgeNumber: string;
  rank?: string;
  role?: string;
}

export interface CaseNote {
  _id: string;
  text: string;
  type?: string;
  addedBy?: CaseOfficer;
  createdAt: string;
}

export interface CaseSuspect {
  _id: string;
  fullName: string;
  nationalId?: string;
  wantedStatus?: WantedStatus;
  photo?: string;
}

export interface CasePersonRef {
  _id: string;
  fullName: string;
  type?: string;
  phone?: string;
}

export interface CaseEvidenceRef {
  _id: string;
  qrCode?: string;
  type?: string;
  description?: string;
  status?: string;
}

export interface Case {
  _id: string;
  caseNumber: string;
  crimeType: string;
  status: CaseStatus;
  priority?: CasePriority;
  description?: string;
  location?: CaseLocation | string;
  assignedOfficerIds: CaseOfficer[];
  notes?: CaseNote[];
  suspectIds?: CaseSuspect[];
  personIds?: CasePersonRef[];
  evidenceIds?: CaseEvidenceRef[];
  createdAt: string;
  updatedAt: string;
  stationId?: Station;
  reporterInfo?: {
    nationalId?: string;
    name?: string;
    phone?: string;
    email?: string;
  };
}

export interface CaseTimeline {
  _id: string;
  type: string;
  text: string;
  user?: { fullName: string; badgeNumber?: string };
  createdAt: string;
}

export interface CaseTimelineResponse {
  caseNumber: string;
  timeline: CaseTimeline[];
}

export type RelationshipType =
  | 'suspect'
  | 'witness'
  | 'victim'
  | 'complainant'
  | 'relative'
  | 'informant'
  | 'associate'
  | 'other';

export interface CasePersonLink {
  _id: string;
  caseId: string;
  citizenFaydaId?: string;
  citizenFnNumber?: string;
  citizenSnapshot?: {
    fullName?: string;
    dateOfBirth?: string;
    gender?: string;
    phone?: string;
    photo?: string;
    nationality?: string;
    address?: CitizenAddress;
  };
  relationshipType: RelationshipType;
  customRole?: string;
  suspectPriority?: 'low' | 'medium' | 'high' | 'main' | 'final';
  suspectStatus?: string;
  notes?: string;
  evidenceReferences?: string[];
  mugshotUrl?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CriminalRecordDraft {
  _id: string;
  caseId: string;
  casePersonLinkId?: string;
  citizenFaydaId?: string;
  citizenSnapshot?: CasePersonLink['citizenSnapshot'];
  status: 'pending' | 'approved' | 'rejected';
  charges?: string[];
  crimeTypes?: string[];
  evidenceSummary?: string;
  notes?: string;
  createdAt: string;
}

export interface EvidenceItem {
  _id: string;
  caseId?: string | { _id: string; caseNumber?: string };
  qrCode?: string;
  type: string;
  description?: string;
  status?: string;
  mediaUrls?: string[];
  location?: { address?: string };
  collectedBy?: { fullName: string; badgeNumber?: string };
  chainOfCustody?: Array<{
    action?: string;
    officerId?: { fullName?: string; badgeNumber?: string };
    timestamp?: string;
    notes?: string;
  }>;
  createdAt: string;
  updatedAt?: string;
}

// ─── Dashboard / Reports ──────────────────────────────────────────────────────

export interface DashboardData {
  totalCases?: number;
  activeCases?: number;
  resolvedCases?: number;
  pendingCases?: number;
  totalAlerts?: number;
  activeAlerts?: number;
  wantedPersons?: number;
  missingPersons?: number;
}

export interface CaseStats {
  total?: number;
  open?: number;
  closed?: number;
  underInvestigation?: number;
  pending?: number;
  byStatus?: Record<string, number>;
  byCrimeType?: Record<string, number>;
}

// ─── Search History ───────────────────────────────────────────────────────────

export interface SearchHistoryEntry {
  id: string;
  query: string;
  queryType: 'name' | 'id';
  timestamp: string;
  result?: {
    fullName: string;
    faydaId?: string;
    wantedStatus?: WantedStatus;
    photo?: string;
    verified?: boolean;
  };
}

// ─── API Wrapper ──────────────────────────────────────────────────────────────

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: Pagination;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  pagination?: Pagination;
}
