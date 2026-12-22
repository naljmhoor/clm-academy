// Domain model for the simulated CLM. Pure types — no React, no store.

export type CaseStatus = 'open' | 'in_progress' | 'need_info' | 'on_hold' | 'closed';
export type Resolution = 'approved' | 'rejected';
export type Priority = 'low' | 'medium' | 'high';
export type CaseType = 'edd' | 'coc' | 'zatca_expiry' | 'license_expiry' | 'authorization' | 'delegation' | 'iban';
export type ClientType = 'borrower' | 'qualified_investor';

export interface User {
  id: string;
  name: string;
  initials: string;
  title: string;
  email: string;
}

/** Lifecycle of any simulated external call (SPL, ZATCA, Masdr, Wathq…). */
export type CallStatus = 'not_triggered' | 'loading' | 'success' | 'failed';

export interface Retrieval<T> {
  status: CallStatus;
  data?: T;
  retrievedAt?: string;
  error?: string;
  attempts: number;
}

export interface Entity {
  id: string; // Client ID
  nameAr: string;
  nameEn?: string;
  cr: string;
  unified: string;
  clientType: ClientType;
  registryStatus: string;
  /** Products the company is enrolled in (drives optional signing groups). */
  products?: ('capex' | 'scf')[];
  /** ASQ-5971: the SCF authorization matrix applies only when this is on (SCF companies only). */
  scfMatrixEnabled?: boolean;
  /** UC008: compliance documents requested from the borrower (one row per document type). */
  complianceRequests?: ComplianceRequest[];
  /** Simulated borrower-side tasks (UC008, UC009). */
  borrowerTasks?: BorrowerTask[];
  // ---- Entity Profile (CLM Phase III) ----
  profileId?: string;
  /** Onboarding product and progress (shown in the Create case entity card). */
  onboardingProduct?: 'Crowdfunding' | 'SCF';
  onboarding?: { done: number; total: number };
  flags?: EntityFlag[];
  blocked?: boolean;
  /** Users added from the Entity Profile (stakeholders from Wathq live on the DD case). */
  addedUsers?: Stakeholder[];
  invitedUsers?: InvitedUser[];
  /** Documents archived from the Entity Profile (hidden from the active list). */
  archivedDocIds?: string[];
  accountLimitIncreased?: boolean;
  wathqSnapshots?: WathqSnapshot[];
  /** Significant entity events recorded by Entity Profile actions (cases add their own). */
  events?: EntityEvent[];
}

export interface EntityFlag {
  id: string;
  type: string;
  reason: string;
  at: string;
  byId: string;
}
export interface InvitedUser {
  id: string;
  name: string;
  nid: string;
  phone: string;
  dob: string;
  type: string;
  addedById: string;
  invitedAt: string;
  status: 'Pending' | 'Expired';
}
export interface WathqSnapshot {
  id: string;
  at: string;
  trigger: string;
  status: 'Success' | 'Failed';
  owners: OwnerRow[];
}
export interface EntityEvent {
  id: string;
  at: string;
  title: string;
  category: 'Entity' | 'Ownership' | 'Documents' | 'Users' | 'Compliance' | 'Cases';
}

export interface UserHistoryEntry {
  id: string;
  action: string;
  previous: string;
  updated: string;
  byId: string;
  at: string;
}

export interface ComplianceRequest {
  id: string;
  docType: string;
  status: 'pending' | 'uploaded';
  requestedAt: string;
  requestedById: string;
  taskId: string;
  uploadedAt?: string;
  file?: FileRef;
}

export interface BorrowerTask {
  id: string;
  kind: 'license_renewal' | 'compliance_documents';
  title: string;
  priority: 'High' | 'Medium' | 'Low';
  createdAt: string;
  dueAt?: string;
  status: 'pending' | 'completed' | 'rejected';
  caseId?: string;
  /** Rejection reason shown to the borrower. */
  note?: string;
}

// ---- KYC -------------------------------------------------------------------

export interface Stakeholder {
  id: string;
  nameAr?: string;
  nameEn?: string;
  idNumber?: string;
  dateOfBirth?: string;
  nationality?: string;
  phone?: string;
  yakeenVerified: boolean;
  role: 'Owner' | 'Executive' | 'Company Director' | 'Representative';
  ownership?: number;
  kind: 'person' | 'company';
  /** False when the person has left the company (Change of Circumstance). */
  active?: boolean;
  // ---- Entity Profile user fields ----
  accountStatus?: 'Registered' | 'Unregistered' | 'Deactivated';
  source?: 'Wathq' | 'Admin';
  phoneVerified?: boolean;
  sanction?: 'Not checked' | 'Clear';
  permissions?: string[];
  history?: UserHistoryEntry[];
  /** Delegation records where this user is the delegated user (BRD Phase III UC008). */
  delegations?: DelegationRecord[];
}

export interface DelegationRecord {
  id: string;
  source: 'External delegation' | 'Internal delegation';
  delegatorIds: string[];
  /** Names at registration time, so the record stays readable if a delegator is later removed. */
  delegatorNames: string[];
  startDate: string;
  endDate?: string;
  primary: string[];
  system: string[];
  document: FileRef;
  createdAt: string;
  createdById: string;
}

// ---- KYB -------------------------------------------------------------------

export interface KybInfo {
  nameAr: string;
  nameEn?: string;
  cr: string;
  unified: string;
  entityType: string;
  paidUpCapital: number;
  totalShares: number;
  pricePerShare: number;
  revenue: number;
  companyAge: string;
  inLiquidation: boolean;
  activities: { id: string; name: string; main?: boolean }[];
}

// ---- National address ------------------------------------------------------

export interface Address {
  city: string;
  district: string;
  street: string;
  shortAddress?: string;
  postalCode: string;
  additionalNumber?: string;
  buildingNumber?: string;
}
export type AddressSource = 'spl' | 'short_address' | 'manual';

export interface AddressState extends Retrieval<Address> {
  source?: AddressSource;
}

// ---- ZATCA -----------------------------------------------------------------

export interface ZatcaInfo {
  certificateNumber: string;
  certificateStatus: 'Valid' | 'Expired';
  issueDate: string;
  expiryDate: string;
  vatNumber?: string;
  vatStatus?: 'Active' | 'Registered' | 'Inactive';
}
export interface ZatcaState extends Retrieval<ZatcaInfo> {
  entryMethod?: 'retrieved' | 'manual';
}

// ---- AML -------------------------------------------------------------------

export type AmlResult =
  | 'not_triggered'
  | 'in_progress'
  | 'clear'
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'reported'
  | 'failed'
  | 'missing_info';

export interface AmlParty {
  id: string;
  name: string;
  kind: 'company' | 'owner';
  result: AmlResult;
  matchSummary?: string;
  decidedBy?: string;
  decidedAt?: string;
}
export interface AmlState {
  screenedAt?: string;
  attempts: number;
  parties: AmlParty[];
}

// ---- Masdr -----------------------------------------------------------------

export interface WorkforceInfo {
  gosiStart: string;
  gosiEnd: string;
  saudiCount: number;
  nonSaudiCount: number;
  saudiWages: number;
  nonSaudiWages: number;
  compliant: boolean;
}

// ---- Ownership -------------------------------------------------------------

export interface OwnerRow {
  id: string;
  name: string;
  idNumber: string;
  role: 'Owner' | 'Executive';
  ownership?: number;
  kind: 'person' | 'company';
}

export interface HierarchyNode {
  id: string;
  name: string;
  kind: 'person' | 'company';
  ownership?: number;
  /** For companies: undefined until retrieved. */
  children?: string[];
  retrieval: 'idle' | 'loading' | 'done' | 'failed';
}

// ---- AOA / signing authority ---------------------------------------------

export interface BotSuggestion {
  documentId: string;
  method: 'jointly' | 'individually';
  signatories: { stakeholderId: string; label?: string }[];
}

export interface AoaState {
  status: 'not_triggered' | 'retrieving' | 'retrieved' | 'unavailable' | 'processing' | 'extracted' | 'extraction_failed';
  source?: 'amaly' | 'upload';
  fileName?: string;
  retrievedAt?: string;
  suggestions?: BotSuggestion[];
  decision?: 'applied' | 'manual';
}

export interface SigningDocument {
  id: string;
  label: string;
  /** ASQ-5972: Facility Contract only — one signing limit (SAR) for the permission; empty = No Limit. */
  limit?: number;
  /** Sub-role label for grouped documents such as "CapEx Payment Agency". */
  groupId?: string;
  required: boolean;
  signatoryIds: string[];
}
export interface SigningGroup {
  id: string;
  label: string;
  /** 'or' = any one selected signatory may sign separately (SCF authorization matrix). */
  mode?: 'all' | 'or';
}
export interface SigningState {
  defaultManagerId?: string;
  groups: SigningGroup[];
  documents: SigningDocument[];
  method?: 'bot' | 'manual';
  savedAt?: string;
}

// ---- Activity license ------------------------------------------------------

export interface FileRef {
  id: string;
  name: string;
  sizeKb: number;
  uploadedAt: string;
  mime: string;
}
export interface License {
  id: string;
  number: number;
  origin: 'borrower' | 'admin';
  file?: FileRef;
  category?: string;
  authority?: string;
  issueDate?: string;
  expiryDate?: string;
}

// ---- Documents, comments, activity -----------------------------------------

export interface CaseDocument {
  id: string;
  name: string;
  type: string;
  uploadedById: string;
  uploadedAt: string;
  file: FileRef;
}

export interface Comment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
  editedAt?: string;
  attachments: FileRef[];
  kind?: 'comment' | 'info_request';
}

export interface ActivityEntry {
  id: string;
  at: string;
  actorId: string | 'system';
  action: string;
  /** Optional "label: from → to" detail line. */
  field?: string;
  from?: string;
  to?: string;
  detail?: string;
  tone?: 'positive' | 'negative' | 'neutral';
}

export interface Consent {
  type: 'Qawaem Consent' | 'Simah Consent' | 'Bayan Consent';
  status: 'accepted' | 'pending';
  signerName: string;
  signerId: string;
}

// ---- Scenario (training knobs) --------------------------------------------

export type Outcome = 'success' | 'fail' | 'fail_then_success';

export interface Scenario {
  spl: Outcome;
  shortAddress: Outcome;
  zatca: Outcome | 'no_vat';
  aml: 'clear' | 'pending_review' | 'fail';
  masdr: Outcome;
  wathq: Outcome;
  aoa: 'available' | 'unavailable';
  aoaExtraction: 'success' | 'fail';
}

export interface EddData {
  stakeholders: Stakeholder[];
  kyb: Retrieval<KybInfo>;
  consents: { acceptedAt: string; items: Consent[] };
  address: AddressState;
  zatca: ZatcaState;
  aml: AmlState;
  workforce: Retrieval<WorkforceInfo>;
  owners: Retrieval<OwnerRow[]>;
  hierarchy: { rootId: string; nodes: Record<string, HierarchyNode> };
  aoa: AoaState;
  signing: SigningState;
  licenses: License[];
}

export interface CaseRecord {
  id: string;
  entityId: string;
  type: CaseType;
  status: CaseStatus;
  resolution?: Resolution;
  resolutionReason?: string;
  priority: Priority;
  assigneeId?: string;
  createdAt: string;
  createdById: string | 'system';
  dueAt: string;
  closedAt?: string;
  closedById?: string;
  /** Total milliseconds spent in Need Info before the current pause. */
  pausedMs: number;
  pausedSince?: string;
  /** Why the case exists (Case Trigger rail card on lifecycle and request cases). */
  trigger?: CaseTrigger;
  /** Approve / reject decision on request-type cases (license renewal, authorization, delegation, IBAN). */
  decision?: Decision;
  coc?: CocData;
  zatcaExpiry?: ZatcaExpiryData;
  licenseExpiry?: LicenseExpiryData;
  authorization?: AuthorizationData;
  delegation?: DelegationData;
  iban?: IbanData;
  /** EDD jobs run once, the first time the case moves to In Progress. */
  jobsTriggered: boolean;
  edd: EddData;
  documents: CaseDocument[];
  comments: Comment[];
  activity: ActivityEntry[];
  scenario: Scenario;
}

// ---- Lifecycle & request case types (Phase II) ----------------------------

export interface CaseTrigger {
  label: string;
  initiatedBy: 'System' | 'Borrower';
  at: string;
}

export interface Decision {
  outcome: Resolution;
  reason?: string;
  at: string;
  byId: string;
}

/** UC001 Change of Circumstance */
export type CocAction = 'review' | 'ownership' | 'configuration';
export interface CocChange {
  id: string;
  field: string;
  previous: string;
  next: string;
  action: CocAction;
}
export interface OwnershipChange {
  id: string;
  name: string;
  ref: string;
  kind: 'Individual' | 'Company';
  previous: string;
  next: string;
  changeType: 'Owner removed' | 'Owner added' | '% changed' | 'Role changed';
  at: string;
}
export interface CocData {
  scenario: 'review' | 'ownership' | 'signing';
  changes: CocChange[];
  ownershipChanges: OwnershipChange[];
  /** Stakeholders who left the company; documents still listing them must be updated. */
  leftIds: string[];
}

/** UC002 ZATCA Certificate Expiry */
export interface Certificate {
  number: string;
  issueDate: string;
  expiryDate: string;
}
export interface ZatcaAttempt {
  id: string;
  at: string;
  by: string; // 'system' or a user id
  result: 'none' | 'found' | 'failed';
  details: string;
}
export interface ZatcaExpiryData {
  expired: Certificate;
  renewed?: Certificate;
  attempts: ZatcaAttempt[];
  /** Training knob: results of the next manual retries, in order (the last one repeats). */
  script: ZatcaAttempt['result'][];
  loading?: boolean;
}

/** UC004 Activity License Expiry (UC009 borrower task) */
export interface RenewedLicense {
  file: FileRef;
  uploadedAt: string;
  category?: string;
  authority?: string;
  issueDate?: string;
  expiryDate?: string;
}
export interface LicenseExpiryData {
  expired: License;
  taskId: string;
  renewed?: RenewedLicense;
}

/** Requester on authorization / delegation cases. All values are fictional. */
export interface Requester {
  name: string;
  phone: string;
  nid: string;
  dobHijri: string;
}

/** UC005 Authorization Request */
export interface AuthorizationData {
  requester: Requester;
  document: FileRef;
  requested: string[];
  granted?: string[];
}

/** UC006 Delegation Request */
export interface Delegator {
  id: string;
  name?: string;
  nid: string;
  dobHijri?: string;
  phone?: string;
  verified: boolean;
  selected: boolean;
  addedBy: 'borrower' | 'admin';
  sentAt?: string;
  respondedAt?: string;
  response?: 'pending' | 'approved';
}
export interface DelegationData {
  requester: Requester;
  documents: FileRef[];
  primary: string[];
  system: string[];
  delegators: Delegator[];
}

/** UC007 IBAN Review */
export interface IbanData {
  iban: string;
  accountName: string;
  bankName: string;
  document: FileRef;
  spareResult: string;
}
