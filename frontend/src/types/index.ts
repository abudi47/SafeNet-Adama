export interface User {
  _id: string;
  badgeNumber: string;
  fullName: string;
  email: string;
  role: 'officer' | 'investigator' | 'admin' | 'commander' | 'cso';
  stationId: Station | string;
  phone?: string;
  rank?: string;
  avatar?: string;
  status: 'active' | 'suspended' | 'inactive';
  createdAt: string;
}

export interface Station {
  _id: string;
  stationCode: string;
  name: string;
  district: string;
  coordinates?: { type: string; coordinates: number[] };
  contactPhone?: string;
  isActive: boolean;
  officerCount?: number;
}

export interface Case {
  _id: string;
  caseNumber: string;
  crimeType: string;
  description?: string;
  status: 'pending' | 'registered' | 'assigned' | 'investigating' | 'under_review' | 'pending_closure' | 'closed' | 'rejected';
  priority: 'low' | 'medium' | 'high' | 'critical';
  location?: { address?: string; coordinates?: { type: string; coordinates: number[] } };
  assignedOfficerIds: (User | string)[];
  suspectIds: (CriminalRecord | string)[];
  evidenceIds: (Evidence | string)[];
  personIds: (Person | string)[];
  mediaUrls?: string[];
  notes: CaseNote[];
  reporterInfo?: { nationalId?: string; name?: string; phone?: string; email?: string };
  createdBy?: User | string;
  stationId?: Station | string;
  createdAt: string;
  updatedAt: string;
}

export interface CaseNote {
  _id: string;
  text: string;
  addedBy: User | string;
  type: 'general' | 'investigation_update' | 'status_change' | 'evidence_note' | 'cso_note';
  createdAt: string;
}

export interface CriminalRecord {
  _id: string;
  nationalId: string;
  fullName: string;
  wantedStatus: 'clear' | 'wanted' | 'missing';
  dateOfBirth?: string;
  gender?: string;
  photo?: string;
  address?: string;
  physicalDescription?: Record<string, any>;
  criminalHistory: Array<{ offense: string; date?: string; caseId?: Case | string; disposition?: string }>;
  associatedCases?: (Case | string)[];
  createdBy?: User | string;
  createdAt: string;
}

export interface Evidence {
  _id: string;
  qrCode: string;
  caseId: Case | string;
  type: 'physical' | 'digital' | 'document' | 'photo' | 'video';
  description?: string;
  mediaUrls: string[];
  status: string;
  location?: string | { type: string; coordinates: number[] };
  chainOfCustody: Array<{ officerId: User | string; action: string; timestamp: string; notes?: string }>;
  collectedBy: User | string;
  createdAt: string;
}

export interface Alert {
  _id: string;
  type: 'crime' | 'missing' | 'wanted' | 'emergency';
  priority: 'low' | 'medium' | 'high';
  title: string;
  message: string;
  status: 'active' | 'resolved';
  createdBy: User | string;
  recipientIds: (User | string)[];
  acknowledgedBy?: Array<{ officerId: User | string; acknowledgedAt: string }>;
  caseId?: Case | string;
  location?: { type: string; coordinates: number[] };
  expiresAt?: string;
  createdAt: string;
}

export interface PatrolLog {
  _id: string;
  officerId: User | string;
  stationId: Station | string;
  status: 'active' | 'completed';
  route: Array<{ lat: number; lng: number; timestamp: string }>;
  startTime: string;
  endTime?: string;
  vehicleId?: string;
}

export interface Hotspot {
  _id: string;
  zoneName?: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  geometry?: { type: string; coordinates: any };
  crimeType?: string;
  confidenceScore?: number;
  predictedCount?: number;
  algorithm?: string;
}

export interface Report {
  _id: string;
  title: string;
  type: 'daily' | 'weekly' | 'monthly';
  period: { start: string; end: string };
  data?: Record<string, any>;
  generatedBy: User | string;
  stationId?: Station | string;
  createdAt: string;
}

export interface Person {
  _id: string;
  fullName: string;
  nationalId?: string;
  type: 'victim' | 'witness' | 'complainant' | 'relative';
  phone?: string;
  address?: string;
  statement?: string;
  caseIds: (Case | string)[];
  createdAt: string;
}

export interface CitizenRecord {
  _id?: string;
  faydaId: string;
  fnNumber?: string;
  fullName: string;
  dateOfBirth?: string;
  gender?: string;
  phone?: string;
  email?: string;
  photo?: string;
  nationality?: string;
  verificationStatus: 'active' | 'suspended' | 'expired' | 'revoked';
  address?: { kebele?: string; woreda?: string; zone?: string; region?: string };
  issuedAt?: string;
  expiresAt?: string;
}

export type RelationshipType =
  | 'suspect' | 'witness' | 'victim' | 'relative'
  | 'complainant' | 'officer' | 'informant' | 'associate' | 'other';

export type SuspectPriority = 'low' | 'medium' | 'high' | 'main' | 'final';
export type SuspectStatus =
  | 'under_investigation' | 'cleared' | 'wanted' | 'confirmed_criminal_candidate';

export type CriminalRecordDraftStatus = 'pending' | 'approved' | 'rejected';

export interface CriminalRecordDraft {
  _id: string;
  caseId: string | Case;
  casePersonLinkId: string | CasePersonLink;
  citizenFaydaId: string;
  citizenFnNumber?: string;
  citizenSnapshot: CasePersonLink['citizenSnapshot'];
  status: CriminalRecordDraftStatus;
  recommendedByOfficerId?: User | string;
  approvedByCommanderId?: User | string;
  rejectedByCommanderId?: User | string;
  rejectionReason?: string;
  charges: string[];
  crimeTypes?: string[];
  evidenceSummary?: string;
  notes?: string;
  criminalRecordId?: string;
  approvedAt?: string;
  rejectedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CasePersonLink {
  _id: string;
  caseId: string;
  citizenFaydaId: string;
  citizenFnNumber?: string;
  citizenSnapshot: {
    fullName?: string;
    dateOfBirth?: string;
    gender?: string;
    phone?: string;
    email?: string;
    photo?: string;
    address?: { kebele?: string; woreda?: string; zone?: string; region?: string };
  };
  relationshipType: RelationshipType;
  customRole?: string;
  suspectPriority?: SuspectPriority;
  suspectStatus?: SuspectStatus;
  notes?: string;
  evidenceReferences?: string[];
  /** Investigation mugshot (case-specific), not the NID card photo */
  mugshotUrl?: string;
  linkedByOfficerId?: User | string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  _id: string;
  userId: User | string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface DashboardStats {
  totalCases: number;
  openCases: number;
  closedThisMonth: number;
  activeOfficers: number;
  activePatrols: number;
  activeAlerts: number;
}
