// Application state for the simulated CLM. Every user-visible action is an intent here,
// and every intent writes to the case's activity log (UC001/UC002 audit rules).

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ActivityEntry,
  Address,
  AddressSource,
  AmlResult,
  CaseRecord,
  CaseStatus,
  Comment,
  Entity,
  FileRef,
  License,
  Priority,
  Resolution,
  SigningDocument,
  User,
  Delegator,
  BorrowerTask,
  ComplianceRequest,
  EntityEvent,
  Stakeholder,
} from '@/domain/types';
import { yakeenNameFor } from '@/mock/seedLifecycle';
import { permissionLabel } from '@/mock/masterData';
import { STATUS_LABEL } from '@/domain/transitions';
import { amlOverall } from '@/domain/eddRules';
import { buildManualEdd, createSeed, CURRENT_USER_ID } from '@/mock/seed';
import * as api from '@/mock/integrations';
import { toast } from './toastStore';

const STORAGE_KEY = 'clm-academy:data:v3';
const DAY_MS = 86_400_000;
export const WORK_FIRST_MESSAGE = 'Move this case to In Progress before working on it.';
const PRIORITY_LABEL: Record<Priority, string> = { low: 'Low', medium: 'Medium', high: 'High' };

let idSeq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(idSeq++).toString(36)}`;
const nowIso = () => new Date().toISOString();

export function makeFileRef(file: File): FileRef {
  return { id: uid('f'), name: file.name, sizeKb: Math.max(1, Math.round(file.size / 1024)), uploadedAt: nowIso(), mime: file.type || 'application/octet-stream' };
}

export interface CloseInput {
  resolution: Resolution;
  /** Optional when approving (ASQ-5954) — stored as "-" when empty. Required when rejecting. */
  reason?: string;
}

export interface LicenseFields {
  category: string;
  authority: string;
  issueDate: string;
  expiryDate: string;
}

interface CaseState {
  users: User[];
  entities: Entity[];
  cases: CaseRecord[];
  currentUserId: string;

  resetAll: () => void;
  /** Restore specific cases (and their entities) to the seed state — used by tours and practice. */
  resetCases: (caseIds: string[]) => void;
  /** Restore entities to the seed and remove cases created for them during training. */
  resetEntities: (entityIds: string[]) => void;

  // Queue / header actions
  changeStatus: (caseId: string, to: Exclude<CaseStatus, 'closed' | 'need_info'>) => void;
  requestInfo: (caseId: string, details: string) => void;
  closeCase: (caseId: string, input: CloseInput) => void;
  setPriority: (caseId: string, p: Priority) => void;
  setAssignee: (caseId: string, userId: string | undefined) => void;

  // Comments
  addComment: (caseId: string, body: string, attachments: FileRef[]) => void;
  editComment: (caseId: string, commentId: string, body: string) => void;
  deleteComment: (caseId: string, commentId: string) => void;

  // Integrations & EDD sections
  runEddJobs: (caseId: string) => Promise<void>;
  retryKyb: (caseId: string) => Promise<void>;
  fetchSplAddress: (caseId: string) => Promise<api.CallResult<Address>>;
  fetchShortAddress: (caseId: string, shortAddress: string) => Promise<api.CallResult<Address>>;
  confirmAddress: (caseId: string, address: Address, source: AddressSource) => void;
  retryZatca: (caseId: string) => Promise<void>;
  setManualVat: (caseId: string, vatNumber: string) => void;
  retryAml: (caseId: string) => Promise<void>;
  decideAml: (caseId: string, partyId: string, decision: 'approved' | 'rejected' | 'ignored' | 'reported') => void;
  retrieveMasdr: (caseId: string) => Promise<void>;
  refreshOwners: (caseId: string) => Promise<void>;
  retrieveCorporateOwners: (caseId: string, nodeId: string) => Promise<void>;
  uploadAoa: (caseId: string, file: File) => Promise<void>;
  applyBotResult: (caseId: string) => void;
  chooseManualSigning: (caseId: string) => void;
  saveSigning: (caseId: string, defaultManagerId: string | undefined, documents: SigningDocument[]) => void;

  // Activity licenses
  addLicense: (caseId: string, data: Pick<License, 'file' | 'category' | 'authority' | 'issueDate' | 'expiryDate'>) => void;
  updateLicense: (caseId: string, licenseId: string, patch: Partial<License>, logLabel?: string) => void;
  removeLicense: (caseId: string, licenseId: string) => void;

  // Documents
  uploadDocument: (caseId: string, type: string, file: File) => void;

  /** Returns false (and explains why) when the case is not In Progress. */
  ensureWorking: (caseId: string) => boolean;

  // UC002 ZATCA certificate expiry
  retryZatcaExpiry: (caseId: string) => Promise<void>;
  // UC004 / UC009 activity license expiry
  simulateBorrowerLicenseUpload: (caseId: string) => void;
  approveRenewedLicense: (caseId: string, fields: LicenseFields) => void;
  rejectRenewedLicense: (caseId: string, reason: string) => void;
  // UC005 authorization
  approveAuthorization: (caseId: string, granted: string[]) => void;
  // UC006 delegation
  toggleDelegator: (caseId: string, delegatorId: string) => void;
  addDelegator: (caseId: string, data: { nid: string; dobHijri: string; phone?: string }) => void;
  updateDelegator: (caseId: string, delegatorId: string, data: { nid: string; dobHijri: string; phone?: string }) => void;
  approveDelegation: (caseId: string) => void;
  // UC005 / UC006 / UC007 shared rejection
  rejectRequest: (caseId: string, reason: string) => void;
  // UC007 IBAN
  approveIban: (caseId: string) => void;
  // UC008 request compliance documents (entity-level; caseId only for the activity log)
  requestComplianceDocuments: (entityId: string, docTypes: string[], caseId?: string) => void;
  simulateComplianceUpload: (entityId: string, requestId: string) => void;

  // DF-4962 Create case manually (Due Diligence only)
  /** Creates a DD case and returns its id, or undefined when the entity already has one. */
  createCaseManually: (entityId: string) => string | undefined;

  // CLM Phase III Entity Profile actions
  flagEntity: (entityId: string, type: string, reason: string) => void;
  resetEntityPassword: (entityId: string) => void;
  setEntityBlocked: (entityId: string, blocked: boolean) => void;
  updateEntityUser: (entityId: string, userId: string, patch: Partial<Stakeholder>, action: string) => void;
  addEntityUser: (entityId: string, data: { type: string; nid: string; dob: string; name: string; phone: string; sendInvitation: boolean; permissions: string[] }) => void;
  resendInvitation: (entityId: string, invitedId: string) => void;
  archiveDocument: (entityId: string, docId: string) => void;
  increaseAccountLimit: (entityId: string) => void;
  /** BRD Phase III UC008: register a delegation that was completed outside Manafa. */
  registerExternalDelegation: (
    entityId: string,
    userId: string,
    data: { delegatorIds: string[]; startDate: string; endDate?: string; primary: string[]; system: string[]; existingDocId?: string; newFile?: FileRef },
  ) => void;
}

/** The entity's Due Diligence case (at most one per entity — DF-4962). */
export const ddCaseFor = (cases: CaseRecord[], entityId: string) => cases.find((c) => c.type === 'edd' && c.entityId === entityId);

export const useClm = create<CaseState>()(
  persist(
    (set, get) => {
      const me = () => get().currentUserId;
      const getCase = (id: string) => get().cases.find((c) => c.id === id);
      const entityOf = (c: CaseRecord) => get().entities.find((e) => e.id === c.entityId)!;
      const updateEntity = (entityId: string, recipe: (draft: Entity) => void) =>
        set((s) => ({
          entities: s.entities.map((e) => {
            if (e.id !== entityId) return e;
            const draft = structuredClone(e);
            recipe(draft);
            return draft;
          }),
        }));
      const setTask = (entityId: string, taskId: string, patch: Partial<BorrowerTask>) =>
        updateEntity(entityId, (e) => {
          const t = e.borrowerTasks?.find((x) => x.id === taskId);
          if (t) Object.assign(t, patch);
        });
      const event = (entityId: string, title: string, category: EntityEvent['category']) =>
        updateEntity(entityId, (e) => {
          e.events = [{ id: uid('ev'), at: nowIso(), title, category }, ...(e.events ?? [])];
        });
      const decide = (d: CaseRecord, outcome: Resolution, reason?: string) => {
        d.decision = { outcome, reason, at: nowIso(), byId: me() };
      };

      /** Clone-and-mutate update of one case. */
      const update = (caseId: string, recipe: (draft: CaseRecord) => void) =>
        set((s) => ({
          cases: s.cases.map((c) => {
            if (c.id !== caseId) return c;
            const draft = structuredClone(c);
            recipe(draft);
            return draft;
          }),
        }));

      const log = (draft: CaseRecord, entry: Omit<ActivityEntry, 'id' | 'at' | 'actorId'> & { actorId?: ActivityEntry['actorId'] }) => {
        draft.activity.unshift({ id: uid('act'), at: nowIso(), actorId: entry.actorId ?? me(), ...entry });
      };

      const pauseSla = (d: CaseRecord) => {
        d.pausedSince = nowIso();
      };
      const resumeSla = (d: CaseRecord) => {
        if (d.pausedSince) {
          d.pausedMs += Date.now() - Date.parse(d.pausedSince);
          d.pausedSince = undefined;
        }
      };

      return {
        ...createSeed(),
        currentUserId: CURRENT_USER_ID,

        resetAll: () => set({ ...createSeed(), currentUserId: CURRENT_USER_ID }),

        resetCases: (caseIds) => {
          const seed = createSeed();
          const entityIds = seed.cases.filter((c) => caseIds.includes(c.id)).map((c) => c.entityId);
          set((s) => ({
            cases: s.cases.map((c) => (caseIds.includes(c.id) ? (seed.cases.find((x) => x.id === c.id) ?? c) : c)),
            entities: s.entities.map((e) => (entityIds.includes(e.id) ? (seed.entities.find((x) => x.id === e.id) ?? e) : e)),
          }));
        },

        resetEntities: (entityIds) => {
          const seed = createSeed();
          const seedIds = new Set(seed.cases.map((c) => c.id));
          set((s) => ({
            entities: s.entities.map((e) => (entityIds.includes(e.id) ? (seed.entities.find((x) => x.id === e.id) ?? e) : e)),
            cases: s.cases
              .filter((c) => !(entityIds.includes(c.entityId) && !seedIds.has(c.id)))
              .map((c) => (entityIds.includes(c.entityId) ? (seed.cases.find((x) => x.id === c.id) ?? c) : c)),
          }));
        },

        changeStatus: (caseId, to) => {
          const before = getCase(caseId);
          if (!before || before.status === to) return;
          update(caseId, (d) => {
            // ASQ-5973: the SLA resumes from where it paused (no reset) when an On Hold case is reactivated.
            if (d.status === 'need_info' || d.status === 'on_hold') resumeSla(d);
            log(d, { action: 'changed the case status', from: STATUS_LABEL[d.status], to: STATUS_LABEL[to] });
            d.status = to;
          });
          toast('Case status updated.');
          // UC013 Main flow 1–2: moving an EDD case to In Progress runs the EDD jobs once.
          if (to === 'in_progress' && before.type === 'edd' && !before.jobsTriggered) void get().runEddJobs(caseId);
        },

        requestInfo: (caseId, details) => {
          update(caseId, (d) => {
            log(d, { action: 'changed the case status', from: STATUS_LABEL[d.status], to: 'Need Info' });
            d.status = 'need_info';
            pauseSla(d);
            d.comments.unshift({ id: uid('c'), authorId: me(), body: details, createdAt: nowIso(), attachments: [], kind: 'info_request' });
          });
          toast('Case status updated.');
        },

        closeCase: (caseId, { resolution, reason }) => {
          const text = reason?.trim() || '-';
          update(caseId, (d) => {
            if (d.status === 'need_info') resumeSla(d);
            log(d, {
              action: 'changed the case status',
              field: 'Resolution',
              from: STATUS_LABEL[d.status],
              to: resolution === 'approved' ? 'Approved' : 'Rejected',
              tone: resolution === 'approved' ? 'positive' : 'negative',
            });
            d.status = 'closed';
            d.resolution = resolution;
            d.resolutionReason = text;
            d.closedAt = nowIso();
            d.closedById = me();
          });
          toast('Case closed.');
        },

        setPriority: (caseId, p) => {
          update(caseId, (d) => {
            if (d.priority === p) return;
            log(d, { action: 'changed the priority', from: PRIORITY_LABEL[d.priority], to: PRIORITY_LABEL[p] });
            d.priority = p;
          });
          toast('Priority updated.');
        },

        setAssignee: (caseId, userId) => {
          const users = get().users;
          update(caseId, (d) => {
            if (d.assigneeId === userId) return;
            const name = (id?: string) => users.find((u) => u.id === id)?.name ?? 'Unassigned';
            log(d, { action: d.assigneeId ? 'reassigned the case' : 'assigned the case', from: name(d.assigneeId), to: name(userId) });
            d.assigneeId = userId;
          });
          toast('Assignee updated.');
        },

        addComment: (caseId, body, attachments) => {
          update(caseId, (d) => {
            d.comments.unshift({ id: uid('c'), authorId: me(), body, createdAt: nowIso(), attachments });
            log(d, { action: 'added a comment' });
          });
        },
        editComment: (caseId, commentId, body) =>
          update(caseId, (d) => {
            const c = d.comments.find((x: Comment) => x.id === commentId);
            if (c) {
              c.body = body;
              c.editedAt = nowIso();
            }
          }),
        deleteComment: (caseId, commentId) =>
          update(caseId, (d) => {
            d.comments = d.comments.filter((x) => x.id !== commentId);
            log(d, { action: 'deleted a comment' });
          }),

        // ---- EDD jobs ------------------------------------------------------

        runEddJobs: async (caseId) => {
          const c = getCase(caseId);
          if (!c) return;
          update(caseId, (d) => {
            d.jobsTriggered = true;
            d.edd.address = { ...d.edd.address, status: 'loading' };
            d.edd.zatca = { ...d.edd.zatca, status: 'loading' };
            d.edd.aoa = { status: 'retrieving' };
            log(d, { actorId: 'system', action: 'started the EDD jobs', detail: 'SPL, ZATCA, AML screening (Mozn), Articles of Association (Amaly)' });
          });
          const entity = entityOf(c);
          const [spl, zatca] = await Promise.all([
            api.callSpl(entity, c.scenario.spl, c.edd.address.attempts + 1),
            api.callZatca(entity, c.scenario.zatca, c.edd.zatca.attempts + 1),
          ]);
          update(caseId, (d) => {
            d.edd.address = spl.ok
              ? { status: 'success', data: spl.data, retrievedAt: nowIso(), attempts: d.edd.address.attempts + 1, source: 'spl' }
              : { ...d.edd.address, status: 'failed', error: spl.error, attempts: d.edd.address.attempts + 1 };
            d.edd.zatca = zatca.ok
              ? { status: 'success', data: zatca.data, retrievedAt: nowIso(), attempts: d.edd.zatca.attempts + 1, entryMethod: zatca.data.vatNumber ? 'retrieved' : undefined }
              : { ...d.edd.zatca, status: 'failed', error: zatca.error, attempts: d.edd.zatca.attempts + 1 };
            log(d, { actorId: 'system', action: spl.ok ? 'retrieved the national address from SPL' : 'failed to retrieve the national address from SPL', detail: spl.ok ? undefined : spl.error });
            log(d, { actorId: 'system', action: zatca.ok ? 'retrieved VAT & Zakat information from ZATCA' : 'failed to retrieve VAT & Zakat information from ZATCA' });
          });
          await get().retryAml(caseId);
          await api.callAoaBot();
          update(caseId, (d) => {
            if (d.scenario.aoa === 'available') {
              d.edd.aoa = { status: 'processing', source: 'amaly', fileName: 'Articles_of_Association.pdf', retrievedAt: nowIso() };
              d.documents.unshift({ id: uid('doc'), name: 'Articles_of_Association.pdf', type: 'Articles of Association', uploadedById: 'system', uploadedAt: nowIso(), file: { id: uid('f'), name: 'Articles_of_Association.pdf', sizeKb: 412, uploadedAt: nowIso(), mime: 'application/pdf' } });
              log(d, { actorId: 'system', action: 'retrieved the Articles of Association from Amaly' });
            } else {
              d.edd.aoa = { status: 'unavailable' };
              log(d, { actorId: 'system', action: 'could not retrieve the Articles of Association from Amaly' });
            }
          });
          if (getCase(caseId)?.edd.aoa.status === 'processing') await finishAoa(caseId);
        },

        retryKyb: async (caseId) => {
          const c = getCase(caseId)!;
          update(caseId, (d) => void (d.edd.kyb.status = 'loading'));
          const res = await api.callWathq(entityOf(c), c.scenario.wathq, c.edd.kyb.attempts + 1);
          update(caseId, (d) => {
            d.edd.kyb = res.ok
              ? { status: 'success', data: res.data, retrievedAt: nowIso(), attempts: d.edd.kyb.attempts + 1 }
              : { ...d.edd.kyb, status: 'failed', error: res.error, attempts: d.edd.kyb.attempts + 1 };
            log(d, { action: res.ok ? 'refreshed company information from Wathq' : 'failed to refresh company information from Wathq' });
          });
          toast(res.ok ? 'Information refreshed.' : res.error, res.ok ? 'success' : 'error');
        },

        fetchSplAddress: async (caseId) => {
          // The retrieved address is only stored after the admin confirms it (UC006 AF-2).
          const c = getCase(caseId)!;
          const attempt = c.edd.address.attempts + 1;
          const res = await api.callSpl(entityOf(c), c.scenario.spl, attempt);
          update(caseId, (d) => {
            d.edd.address.attempts = attempt;
            if (!res.ok) {
              if (!d.edd.address.data) d.edd.address.status = 'failed';
              d.edd.address.error = res.error;
            }
            log(d, { action: res.ok ? 'retried the SPL request' : 'retried the SPL request — failed', detail: res.ok ? undefined : res.error });
          });
          if (!res.ok) toast(res.error, 'error');
          return res;
        },

        fetchShortAddress: async (caseId, shortAddress) => {
          const c = getCase(caseId)!;
          const attempt = c.edd.address.attempts + 1;
          const res = await api.callSplShortAddress(entityOf(c), shortAddress, c.scenario.shortAddress, attempt);
          update(caseId, (d) => {
            d.edd.address.attempts = attempt;
            log(d, { action: res.ok ? `retrieved an address using short address ${shortAddress.toUpperCase()}` : `short address retrieval failed for ${shortAddress.toUpperCase()}` });
          });
          return res;
        },

        confirmAddress: (caseId, address, source) => {
          update(caseId, (d) => {
            const prev = d.edd.address.data;
            d.edd.address = { status: 'success', data: address, retrievedAt: nowIso(), attempts: d.edd.address.attempts, source };
            const changed = (Object.keys(address) as (keyof Address)[]).filter((k) => (address[k] ?? '') !== (prev?.[k] ?? ''));
            log(d, {
              action: 'edited the national address',
              detail: `Source: ${source === 'manual' ? 'Manual entry' : source === 'short_address' ? 'Short address (SPL)' : 'SPL'} · ${changed.length} field${changed.length === 1 ? '' : 's'} changed`,
            });
          });
          toast('National address updated.');
        },

        retryZatca: async (caseId) => {
          const c = getCase(caseId)!;
          update(caseId, (d) => void (d.edd.zatca.status = 'loading'));
          const res = await api.callZatca(entityOf(c), c.scenario.zatca, c.edd.zatca.attempts + 1);
          update(caseId, (d) => {
            const manualVat = d.edd.zatca.entryMethod === 'manual' ? d.edd.zatca.data?.vatNumber : undefined;
            d.edd.zatca = res.ok
              ? { status: 'success', data: { ...res.data, vatNumber: res.data.vatNumber ?? manualVat }, retrievedAt: nowIso(), attempts: d.edd.zatca.attempts + 1, entryMethod: res.data.vatNumber ? 'retrieved' : d.edd.zatca.entryMethod }
              : { ...d.edd.zatca, status: d.edd.zatca.data ? 'success' : 'failed', error: res.error, attempts: d.edd.zatca.attempts + 1 };
            log(d, { action: res.ok ? 'retried ZATCA retrieval' : 'retried ZATCA retrieval — failed' });
          });
          toast(res.ok ? 'Information refreshed.' : 'Failed to retrieve VAT & Zakat information from ZATCA.', res.ok ? 'success' : 'error');
        },

        setManualVat: (caseId, vatNumber) => {
          update(caseId, (d) => {
            const prev = d.edd.zatca.data?.vatNumber;
            d.edd.zatca.data = { ...(d.edd.zatca.data ?? { certificateNumber: '', certificateStatus: 'Valid', issueDate: '', expiryDate: '' }), vatNumber, vatStatus: d.edd.zatca.data?.vatStatus };
            d.edd.zatca.entryMethod = 'manual';
            if (d.edd.zatca.status !== 'success') d.edd.zatca.status = d.edd.zatca.data.certificateNumber ? 'success' : d.edd.zatca.status;
            log(d, { action: 'entered the VAT number manually', field: 'VAT number', from: prev ?? 'Not returned', to: vatNumber });
          });
          toast('VAT number saved.');
        },

        retryAml: async (caseId) => {
          update(caseId, (d) => {
            d.edd.aml.parties.forEach((p) => {
              if (!['approved', 'rejected', 'reported'].includes(p.result)) p.result = 'in_progress';
            });
          });
          await api.callAmlScreening();
          const c = getCase(caseId)!;
          update(caseId, (d) => {
            d.edd.aml.attempts += 1;
            d.edd.aml.screenedAt = nowIso();
            d.edd.aml.parties.forEach((p, i) => {
              if (p.result !== 'in_progress') return;
              if (c.scenario.aml === 'fail') p.result = 'failed';
              else if (c.scenario.aml === 'pending_review' && i === 2) {
                p.result = 'pending_review';
                p.matchSummary = 'Potential PEP match (domestic) — name similarity 87 %, date of birth not confirmed.';
              } else if (p.matchSummary && p.result === 'in_progress') p.result = 'pending_review';
              else p.result = 'clear';
            });
            const overall = amlOverall(d.edd.aml.parties);
            log(d, { actorId: 'system', action: 'completed AML screening (Mozn)', detail: overall === 'verified' ? 'All parties clear' : overall === 'pending_review' ? 'At least one result requires review' : 'Screening incomplete' });
          });
        },

        decideAml: (caseId, partyId, decision) => {
          const map: Record<typeof decision, AmlResult> = { approved: 'approved', rejected: 'rejected', ignored: 'clear', reported: 'reported' };
          const label = { approved: 'Approved', rejected: 'Rejected', ignored: 'Ignored', reported: 'Reported to MOZN' }[decision];
          update(caseId, (d) => {
            const p = d.edd.aml.parties.find((x) => x.id === partyId);
            if (!p) return;
            log(d, { action: 'recorded an AML decision', field: p.name, from: 'Pending Review', to: label, tone: decision === 'rejected' ? 'negative' : 'neutral' });
            p.result = map[decision];
            p.decidedBy = me();
            p.decidedAt = nowIso();
            // UC008 AF-4: an AML rejection closes the EDD immediately.
            if (decision === 'rejected' && d.status !== 'closed') {
              if (d.status === 'need_info') resumeSla(d);
              log(d, { actorId: 'system', action: 'closed the case', field: 'Resolution', from: STATUS_LABEL[d.status], to: 'Rejected', tone: 'negative' });
              d.status = 'closed';
              d.resolution = 'rejected';
              d.resolutionReason = `AML Rejected — ${p.name}.`;
              d.closedAt = nowIso();
              d.closedById = me();
            }
          });
          toast(decision === 'rejected' ? 'AML result rejected. The EDD case was closed as Rejected.' : 'AML decision saved.');
        },

        retrieveMasdr: async (caseId) => {
          const c = getCase(caseId)!;
          update(caseId, (d) => void (d.edd.workforce.status = 'loading'));
          const res = await api.callMasdr(entityOf(c), c.scenario.masdr, c.edd.workforce.attempts + 1);
          update(caseId, (d) => {
            d.edd.workforce = res.ok
              ? { status: 'success', data: res.data, retrievedAt: nowIso(), attempts: d.edd.workforce.attempts + 1 }
              : { ...d.edd.workforce, status: 'failed', error: res.error, attempts: d.edd.workforce.attempts + 1 };
            log(d, { action: res.ok ? 'retrieved workforce information from Masdr' : 'failed to retrieve workforce information from Masdr' });
          });
          if (res.ok) toast('Information refreshed.');
        },

        refreshOwners: async (caseId) => {
          const c = getCase(caseId)!;
          update(caseId, (d) => void (d.edd.owners.status = 'loading'));
          const res = await api.callWathq(entityOf(c), c.scenario.wathq, c.edd.owners.attempts + 1);
          update(caseId, (d) => {
            d.edd.owners.attempts += 1;
            if (res.ok) {
              d.edd.owners.status = 'success';
              d.edd.owners.retrievedAt = nowIso();
            } else {
              d.edd.owners.status = d.edd.owners.data ? 'success' : 'failed';
              d.edd.owners.error = res.error;
            }
            log(d, { action: res.ok ? 'refreshed owners & executives from Wathq' : 'failed to refresh owners & executives from Wathq' });
          });
          const after = getCase(caseId)!;
          updateEntity(after.entityId, (e) => {
            e.wathqSnapshots = [
              { id: uid('ws'), at: nowIso(), trigger: `Manual refresh · ${get().users.find((u) => u.id === me())?.name ?? 'Admin'}`, status: res.ok ? 'Success' : 'Failed', owners: res.ok ? (after.edd.owners.data ?? []) : [] },
              ...(e.wathqSnapshots ?? []),
            ];
          });
          toast(res.ok ? 'Information refreshed.' : res.error, res.ok ? 'success' : 'error');
        },

        retrieveCorporateOwners: async (caseId, nodeId) => {
          const c = getCase(caseId)!;
          const depth = nodeId.split('.').length - 1;
          update(caseId, (d) => void (d.edd.hierarchy.nodes[nodeId].retrieval = 'loading'));
          const res = await api.callOwnersApi(nodeId, depth);
          update(caseId, (d) => {
            const node = d.edd.hierarchy.nodes[nodeId];
            if (!res.ok) {
              node.retrieval = 'failed';
              return;
            }
            res.data.forEach((child) => (d.edd.hierarchy.nodes[child.id] = child));
            node.children = res.data.map((x) => x.id);
            node.retrieval = 'done';
            log(d, { action: 'retrieved ownership', detail: c.edd.hierarchy.nodes[nodeId].name });
          });
        },

        uploadAoa: async (caseId, file) => {
          const ref = makeFileRef(file);
          update(caseId, (d) => {
            d.edd.aoa = { status: 'processing', source: 'upload', fileName: ref.name, retrievedAt: nowIso() };
            d.documents.unshift({ id: uid('doc'), name: ref.name, type: 'Articles of Association', uploadedById: me(), uploadedAt: nowIso(), file: ref });
            log(d, { action: 'uploaded the Articles of Association', detail: ref.name });
          });
          await finishAoa(caseId);
        },

        applyBotResult: (caseId) => {
          update(caseId, (d) => {
            const sugg = d.edd.aoa.suggestions ?? [];
            d.edd.signing.documents = d.edd.signing.documents.map((doc) => {
              const s = sugg.find((x) => x.documentId === doc.id);
              return s ? { ...doc, signatoryIds: s.signatories.map((x) => x.stakeholderId) } : doc;
            });
            if (!d.edd.signing.defaultManagerId) d.edd.signing.defaultManagerId = sugg[0]?.signatories[0]?.stakeholderId;
            d.edd.signing.method = 'bot';
            d.edd.signing.savedAt = nowIso();
            d.edd.aoa.decision = 'applied';
            log(d, { action: 'applied the AOA bot result to signing authority' });
          });
          toast('AOA result applied.');
        },

        chooseManualSigning: (caseId) =>
          update(caseId, (d) => {
            d.edd.aoa.decision = 'manual';
            log(d, { action: 'rejected the AOA bot suggestion and chose manual entry' });
          }),

        saveSigning: (caseId, defaultManagerId, documents) => {
          update(caseId, (d) => {
            d.edd.signing.defaultManagerId = defaultManagerId;
            d.edd.signing.documents = documents;
            d.edd.signing.method = 'manual';
            d.edd.signing.savedAt = nowIso();
            log(d, { action: 'updated the signing authority', detail: `${documents.filter((x) => x.signatoryIds.length).length} of ${documents.length} documents configured` });
          });
          toast(getCase(caseId)?.type === 'coc' ? 'Signing authority updated.' : 'Authorized signatories updated.');
        },

        addLicense: (caseId, data) => {
          update(caseId, (d) => {
            const number = Math.max(0, ...d.edd.licenses.map((l) => l.number)) + 1;
            d.edd.licenses.push({ id: uid('lic'), number, origin: 'admin', ...data });
            if (data.file) d.documents.unshift({ id: uid('doc'), name: data.file.name, type: 'Activity License', uploadedById: me(), uploadedAt: nowIso(), file: data.file });
            log(d, { action: 'added an activity license', detail: `License ${number} · ${data.category ?? ''} · ${data.authority ?? ''}` });
          });
          toast('Activity license added.');
        },

        updateLicense: (caseId, licenseId, patch, logLabel) =>
          update(caseId, (d) => {
            const l = d.edd.licenses.find((x) => x.id === licenseId);
            if (!l) return;
            Object.assign(l, patch);
            if (logLabel) log(d, { action: 'updated an activity license', detail: `License ${l.number} · ${logLabel}` });
          }),

        removeLicense: (caseId, licenseId) =>
          update(caseId, (d) => {
            const l = d.edd.licenses.find((x) => x.id === licenseId);
            d.edd.licenses = d.edd.licenses.filter((x) => x.id !== licenseId);
            if (l) log(d, { action: 'removed an activity license', detail: `License ${l.number}` });
          }),

        ensureWorking: (caseId) => {
          const c = getCase(caseId);
          if (c?.status === 'in_progress') return true;
          toast(c?.status === 'closed' ? 'Closed cases are read-only.' : WORK_FIRST_MESSAGE, 'error');
          return false;
        },

        // ---- UC002 ZATCA certificate expiry -------------------------------------

        retryZatcaExpiry: async (caseId) => {
          if (!get().ensureWorking(caseId)) return;
          update(caseId, (d) => void (d.zatcaExpiry!.loading = true));
          await api.callAmlScreening(); // simulated network delay
          const c = getCase(caseId)!;
          const z = c.zatcaExpiry!;
          const manual = z.attempts.filter((a) => a.by !== 'system').length;
          const result = z.script[Math.min(manual, z.script.length - 1)] ?? 'none';
          update(caseId, (d) => {
            const zd = d.zatcaExpiry!;
            zd.loading = false;
            const details = result === 'found' ? 'Renewed certificate retrieved' : result === 'failed' ? 'Service unavailable' : 'No renewed certificate found';
            zd.attempts.unshift({ id: uid('za'), at: nowIso(), by: me(), result, details });
            if (result === 'found') {
              const today = new Date();
              const next = new Date(today.getTime() + 365 * DAY_MS);
              zd.renewed = { number: `3${String(Date.now()).slice(-9)}`, issueDate: today.toISOString().slice(0, 10), expiryDate: next.toISOString().slice(0, 10) };
            }
            log(d, { action: 'retried the ZATCA certificate retrieval', detail: details, tone: result === 'found' ? 'positive' : result === 'failed' ? 'negative' : 'neutral' });
          });
          if (result === 'found') toast('A renewed certificate was retrieved from ZATCA and saved. You can now resolve the case.');
          else if (result === 'failed') toast('ZATCA service could not be reached. Try again in a few minutes.', 'error');
          else toast('No renewed certificate was found in ZATCA.', 'error');
        },

        // ---- UC004 / UC009 activity license expiry ------------------------------

        simulateBorrowerLicenseUpload: (caseId) => {
          const c = getCase(caseId);
          if (!c?.licenseExpiry || c.licenseExpiry.renewed) return;
          const file: FileRef = { id: uid('f'), name: 'Renewed_Activity_License.pdf', sizeKb: 214, uploadedAt: nowIso(), mime: 'application/pdf' };
          update(caseId, (d) => {
            d.licenseExpiry!.renewed = { file, uploadedAt: nowIso() };
            d.documents.unshift({ id: uid('doc'), name: file.name, type: 'Activity License', uploadedById: 'borrower', uploadedAt: nowIso(), file });
            log(d, { actorId: 'system', action: 'received the renewed Activity License from the borrower', detail: 'Borrower task "Renew Activity License" completed' });
          });
          setTask(c.entityId, c.licenseExpiry.taskId, { status: 'completed', note: undefined });
          toast('The borrower uploaded the renewed Activity License.');
        },

        approveRenewedLicense: (caseId, fields) => {
          if (!get().ensureWorking(caseId)) return;
          update(caseId, (d) => {
            Object.assign(d.licenseExpiry!.renewed!, fields);
            decide(d, 'approved');
            log(d, { action: 'approved the renewed Activity License', detail: `${fields.category} · ${fields.authority} · expires ${fields.expiryDate}`, tone: 'positive' });
          });
          toast('License approved and saved as the new Activity License.');
        },

        rejectRenewedLicense: (caseId, reason) => {
          if (!get().ensureWorking(caseId)) return;
          const c = getCase(caseId)!;
          update(caseId, (d) => {
            decide(d, 'rejected', reason);
            log(d, { action: 'rejected the renewed Activity License', detail: reason, tone: 'negative' });
          });
          setTask(c.entityId, c.licenseExpiry!.taskId, { status: 'rejected', note: reason });
          toast('License rejected. The reason was sent to the borrower.');
        },

        // ---- UC005 authorization ------------------------------------------------

        approveAuthorization: (caseId, granted) => {
          if (!get().ensureWorking(caseId)) return;
          update(caseId, (d) => {
            d.authorization!.granted = granted;
            decide(d, 'approved');
            log(d, { action: 'approved the authorization request', detail: `${granted.length} permissions granted: ${granted.map(permissionLabel).join(', ')}`, tone: 'positive' });
          });
          toast('Authorization approved. The status changed to Accepted.');
        },

        // ---- UC006 delegation ---------------------------------------------------

        toggleDelegator: (caseId, delegatorId) =>
          update(caseId, (d) => {
            const x = d.delegation!.delegators.find((y) => y.id === delegatorId);
            if (x) x.selected = !x.selected;
          }),

        addDelegator: (caseId, data) => {
          const delegator: Delegator = { id: uid('dl'), nid: data.nid, dobHijri: data.dobHijri, phone: data.phone, name: yakeenNameFor(data.nid), verified: true, selected: true, addedBy: 'admin' };
          update(caseId, (d) => {
            d.delegation!.delegators.push(delegator);
            log(d, { action: 'added a delegator', detail: `${delegator.name} · verified with Yakeen` });
          });
          toast('Delegator added to this case.');
        },

        updateDelegator: (caseId, delegatorId, data) => {
          update(caseId, (d) => {
            const x = d.delegation!.delegators.find((y) => y.id === delegatorId);
            if (!x) return;
            Object.assign(x, data, { name: x.name ?? yakeenNameFor(data.nid), verified: true });
            log(d, { action: 'updated a delegator', detail: `${x.name} · verified with Yakeen` });
          });
          toast('Delegator updated.');
        },

        approveDelegation: (caseId) => {
          if (!get().ensureWorking(caseId)) return;
          update(caseId, (d) => {
            const chosen = d.delegation!.delegators.filter((x) => x.selected);
            chosen.forEach((x) => Object.assign(x, { sentAt: nowIso(), response: 'pending' }));
            decide(d, 'approved');
            log(d, { action: 'approved the delegation request', detail: `Sent to ${chosen.map((x) => x.name).join(', ')} for signature`, tone: 'positive' });
          });
          toast('Delegation approved. The request was sent to the selected delegators.');
          // Simulated delegator response (the admin does not have to wait for it to close the case).
          setTimeout(() => {
            update(caseId, (d) => {
              d.delegation?.delegators.filter((x) => x.response === 'pending').forEach((x) => Object.assign(x, { response: 'approved', respondedAt: nowIso() }));
              log(d, { actorId: 'system', action: 'received the delegator response', detail: 'Approved' });
            });
          }, 6000);
        },

        rejectRequest: (caseId, reason) => {
          if (!get().ensureWorking(caseId)) return;
          const c = getCase(caseId)!;
          const what = { authorization: 'authorization request', delegation: 'delegation request', iban: 'IBAN' }[c.type as 'authorization'] ?? 'request';
          update(caseId, (d) => {
            decide(d, 'rejected', reason);
            log(d, { action: `rejected the ${what}`, detail: reason, tone: 'negative' });
          });
          toast(`The ${what} was rejected. Close the case to finish.`);
        },

        approveIban: (caseId) => {
          if (!get().ensureWorking(caseId)) return;
          update(caseId, (d) => {
            decide(d, 'approved');
            log(d, { action: 'approved the IBAN', tone: 'positive' });
          });
          toast('IBAN approved and saved for the company.');
        },

        // ---- UC008 request compliance documents ---------------------------------

        requestComplianceDocuments: (entityId, docTypes, caseId) => {
          const e = get().entities.find((x) => x.id === entityId);
          if (!e) return;
          const pending = new Set((e.complianceRequests ?? []).filter((r) => r.status === 'pending').map((r) => r.docType));
          const fresh = docTypes.filter((t) => !pending.has(t)); // UC008: never duplicate a pending request
          if (!fresh.length) return;
          const taskId = uid('task');
          const at = nowIso();
          updateEntity(entityId, (d) => {
            const reqs: ComplianceRequest[] = fresh.map((docType) => ({ id: uid('cr'), docType, status: 'pending', requestedAt: at, requestedById: me(), taskId }));
            d.complianceRequests = [...(d.complianceRequests ?? []).filter((r) => !fresh.includes(r.docType)), ...reqs];
            d.borrowerTasks = [...(d.borrowerTasks ?? []), { id: taskId, kind: 'compliance_documents', title: 'Compliance Documents Task', priority: 'High', createdAt: at, dueAt: new Date(Date.now() + 30 * DAY_MS).toISOString(), status: 'pending', caseId }];
          });
          if (caseId) update(caseId, (d) => log(d, { action: 'requested compliance documents', detail: fresh.join(', ') }));
          toast(`Request sent — ${fresh.length} document${fresh.length === 1 ? '' : 's'} requested. The borrower has been sent an upload task.`);
        },

        simulateComplianceUpload: (entityId, requestId) => {
          const e = get().entities.find((x) => x.id === entityId);
          const req = e?.complianceRequests?.find((r) => r.id === requestId);
          if (!e || !req || req.status !== 'pending') return;
          const name = `${req.docType.replace(/[^A-Za-z0-9]+/g, '_')}.pdf`;
          updateEntity(entityId, (d) => {
            const r = d.complianceRequests!.find((x) => x.id === requestId)!;
            Object.assign(r, { status: 'uploaded', uploadedAt: nowIso(), file: { id: uid('f'), name, sizeKb: 180, uploadedAt: nowIso(), mime: 'application/pdf' } });
            const open = d.complianceRequests!.some((x) => x.taskId === r.taskId && x.status === 'pending');
            const t = d.borrowerTasks?.find((x) => x.id === r.taskId);
            if (t && !open) t.status = 'completed';
          });
          toast(`The borrower uploaded ${req.docType}.`);
        },

        // ---- DF-4962 Create case manually ------------------------------------

        createCaseManually: (entityId) => {
          const st = get();
          const entity = st.entities.find((e) => e.id === entityId);
          if (!entity || ddCaseFor(st.cases, entityId)) return undefined; // one DD case per entity, open or closed
          const max = Math.max(...st.cases.map((c) => Number(c.id.replace('CS-', '')) || 0));
          const id = `CS-${max + 1}`;
          const now = Date.now();
          const record: CaseRecord = {
            id,
            entityId,
            type: 'edd',
            status: 'open',
            priority: 'high',
            createdAt: new Date(now).toISOString(),
            createdById: me(),
            dueAt: new Date(now + 72 * 3_600_000).toISOString(),
            pausedMs: 0,
            jobsTriggered: false,
            edd: buildManualEdd(entity, now),
            documents: [],
            comments: [],
            activity: [{ id: uid('act'), at: nowIso(), actorId: me(), action: 'created the case manually', detail: `Due Diligence · ${entity.nameAr}` }],
            scenario: { spl: 'success', shortAddress: 'success', zatca: 'success', aml: 'clear', masdr: 'success', wathq: 'success', aoa: 'available', aoaExtraction: 'success' },
          };
          set((s) => ({ cases: [record, ...s.cases] }));
          toast(`Case ${id} created.`);
          return id;
        },

        // ---- Entity Profile actions -----------------------------------------------

        flagEntity: (entityId, type, reason) => {
          updateEntity(entityId, (e) => {
            e.flags = [{ id: uid('fl'), type, reason, at: nowIso(), byId: me() }, ...(e.flags ?? [])];
          });
          event(entityId, `Entity flagged: ${type}`, 'Entity');
          toast('Entity flagged.');
        },

        resetEntityPassword: (entityId) => {
          event(entityId, 'Password reset requested', 'Entity');
          toast('Password reset link sent to the entity.');
        },

        setEntityBlocked: (entityId, blocked) => {
          updateEntity(entityId, (e) => void (e.blocked = blocked));
          event(entityId, blocked ? 'Company blocked' : 'Company unblocked', 'Entity');
          toast(blocked ? 'Entity blocked. Its users can no longer sign in.' : 'Entity unblocked.');
        },

        updateEntityUser: (entityId, userId, patch, action) => {
          const entry = (prev: Stakeholder) => {
            const changed = (Object.keys(patch) as (keyof Stakeholder)[]).filter((k) => k !== 'history' && JSON.stringify(prev[k]) !== JSON.stringify(patch[k]));
            const show = (v: unknown) => (Array.isArray(v) ? `${v.length} items` : v === undefined || v === '' ? '-' : String(v));
            return { id: uid('uh'), action, previous: changed.map((k) => show(prev[k])).join(', ') || '-', updated: changed.map((k) => show(patch[k])).join(', ') || '-', byId: me(), at: nowIso() };
          };
          const dd = ddCaseFor(get().cases, entityId);
          if (dd?.edd.stakeholders.some((x) => x.id === userId)) {
            update(dd.id, (d) => {
              const u = d.edd.stakeholders.find((x) => x.id === userId)!;
              const h = entry(u);
              Object.assign(u, patch);
              u.history = [h, ...(u.history ?? [])];
              log(d, { action: `updated a user from the Entity Profile — ${action}`, detail: u.nameAr ?? u.nameEn });
            });
          } else {
            updateEntity(entityId, (e) => {
              const u = e.addedUsers?.find((x) => x.id === userId);
              if (!u) return;
              const h = entry(u);
              Object.assign(u, patch);
              u.history = [h, ...(u.history ?? [])];
            });
          }
          if (patch.accountStatus === 'Deactivated') event(entityId, 'User deactivated', 'Users');
          if (action !== 'Register external delegation') toast(action === 'Edit user information' ? 'User information updated.' : `${action} — done.`);
        },

        addEntityUser: (entityId, data) => {
          if (data.sendInvitation) {
            updateEntity(entityId, (e) => {
              e.invitedUsers = [{ id: uid('inv'), name: data.name, nid: data.nid, phone: data.phone, dob: data.dob, type: data.type, addedById: me(), invitedAt: nowIso(), status: 'Pending' }, ...(e.invitedUsers ?? [])];
            });
            event(entityId, `${data.name} invited`, 'Users');
            toast('Invitation sent.');
            return;
          }
          const user: Stakeholder = {
            id: uid('usr'),
            nameAr: /[\u0600-\u06FF]/.test(data.name) ? data.name : undefined,
            nameEn: /[\u0600-\u06FF]/.test(data.name) ? undefined : data.name,
            idNumber: data.nid,
            dateOfBirth: data.dob,
            phone: data.phone,
            nationality: data.nid.startsWith('1') ? 'Saudi' : undefined,
            yakeenVerified: true,
            role: data.type === 'Owner' ? 'Owner' : data.type === 'Executive' ? 'Executive' : 'Representative',
            kind: 'person',
            accountStatus: 'Unregistered',
            source: 'Admin',
            permissions: data.permissions,
          };
          updateEntity(entityId, (e) => void (e.addedUsers = [...(e.addedUsers ?? []), user]));
          event(entityId, `${data.name} added`, 'Users');
          toast('User added.');
        },

        resendInvitation: (entityId, invitedId) => {
          updateEntity(entityId, (e) => {
            const i = e.invitedUsers?.find((x) => x.id === invitedId);
            if (i) Object.assign(i, { invitedAt: nowIso(), status: 'Pending' });
          });
          toast('Invitation resent.');
        },

        archiveDocument: (entityId, docId) => {
          updateEntity(entityId, (e) => void (e.archivedDocIds = [...(e.archivedDocIds ?? []), docId]));
          event(entityId, 'Document archived', 'Documents');
          toast('Document archived.');
        },

        increaseAccountLimit: (entityId) => {
          updateEntity(entityId, (e) => void (e.accountLimitIncreased = true));
          toast('Account limit increased. The entity can add more than three active accounts.');
        },

        registerExternalDelegation: (entityId, userId, data) => {
          const st = get();
          const dd = ddCaseFor(st.cases, entityId);
          const entity = st.entities.find((e) => e.id === entityId);
          if (!entity) return;
          // Everyone linked to the entity: Wathq stakeholders on the DD case + users added from the profile.
          const people = [...(dd?.edd.stakeholders ?? []), ...(entity.addedUsers ?? [])];
          const name = (id: string) => {
            const x = people.find((u) => u.id === id);
            return x?.nameAr ?? x?.nameEn ?? '-';
          };
          let document: FileRef | undefined;
          if (data.newFile) {
            // AF #2: a new upload is saved with the company documents as a Delegation Document, then linked.
            document = data.newFile;
            if (dd) {
              update(dd.id, (d) => {
                d.documents.unshift({ id: uid('doc'), name: data.newFile!.name, type: 'Delegation Document', uploadedById: me(), uploadedAt: nowIso(), file: data.newFile! });
                log(d, { action: 'uploaded a delegation document from the Entity Profile', detail: data.newFile!.name });
              });
            }
          } else {
            // AF #1: link an existing company document without duplicating it.
            document = st.cases.filter((c) => c.entityId === entityId).flatMap((c) => c.documents).find((d) => d.id === data.existingDocId)?.file;
          }
          if (!document) return;
          const target = people.find((u) => u.id === userId);
          if (!target) return;
          const record = {
            id: uid('dlg'),
            source: 'External delegation' as const,
            delegatorIds: data.delegatorIds,
            delegatorNames: data.delegatorIds.map(name),
            startDate: data.startDate,
            endDate: data.endDate,
            primary: data.primary,
            system: data.system,
            document,
            createdAt: nowIso(),
            createdById: me(),
          };
          const permissions = [...new Set([...(target.permissions ?? []), ...data.system])];
          get().updateEntityUser(entityId, userId, { delegations: [record, ...(target.delegations ?? [])], permissions }, 'Register external delegation');
          event(entityId, `Delegation Granted to ${name(userId)}`, 'Users');
          toast('External delegation registered.');
        },

        uploadDocument: (caseId, type, file) => {
          const ref = makeFileRef(file);
          update(caseId, (d) => {
            d.documents.unshift({ id: uid('doc'), name: ref.name, type, uploadedById: me(), uploadedAt: nowIso(), file: ref });
            log(d, { action: 'uploaded a document', detail: `${type} — ${ref.name}` });
          });
          toast('Document uploaded.');
        },
      };

      async function finishAoa(caseId: string) {
        await api.callAoaBot();
        const c = getCase(caseId);
        if (!c) return;
        update(caseId, (d) => {
          if (c.scenario.aoaExtraction === 'fail') {
            d.edd.aoa.status = 'extraction_failed';
            log(d, { actorId: 'system', action: 'AOA reader could not extract signing authority' });
            return;
          }
          d.edd.aoa.status = 'extracted';
          d.edd.aoa.suggestions = api.generateBotSuggestions(
            d.edd.stakeholders,
            d.edd.signing.documents.filter((x) => !x.groupId).map((x) => x.id),
          );
          log(d, { actorId: 'system', action: 'AOA reader extracted signing authority' });
        });
      }
    },
    {
      name: STORAGE_KEY,
      version: 1,
      partialize: (s) => ({ users: s.users, entities: s.entities, cases: s.cases, currentUserId: s.currentUserId }),
    },
  ),
);

export const useCase = (id: string | undefined) => useClm((s) => s.cases.find((c) => c.id === id));
export const useEntity = (id: string | undefined) => useClm((s) => s.entities.find((e) => e.id === id));
export const useUsers = () => useClm((s) => s.users);
export const useCurrentUser = () => useClm((s) => s.users.find((u) => u.id === s.currentUserId)!);
