// Entity Profile tabs: Bank Information (UC005), Cases (UC006), Documents (UC001 Documents).

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { Archive, Landmark, MonitorSmartphone, Plus, Search, Send } from 'lucide-react';
import type { CaseRecord, CaseStatus, CaseType, Entity } from '@/domain/types';
import { STATUS_LABEL, STATUS_ORDER } from '@/domain/transitions';
import { CASE_TYPE_META, DOCUMENT_TYPES } from '@/mock/masterData';
import { useClm, useUsers } from '@/store/caseStore';
import { Badge } from '@/clm/components/ui/Badge';
import { Button } from '@/clm/components/ui/Button';
import { Dialog } from '@/clm/components/ui/Dialog';
import { MultiSelect, Select } from '@/clm/components/ui/Select';
import { Avatar, EmptyState, FileInput, FormField } from '@/clm/components/ui/misc';
import { fmtDateTime } from '@/clm/format';
import { CaseTypeBadge, ResolutionBadge, STATUS_TONE } from '../case-shared/caseControls';
import { FileActions } from '../case-workspace/dialogs/documents';
import { Masked } from '../case-workspace/lifecycle/shared';
import { BorrowerPreview } from '../borrower/BorrowerPreview';
import { ComplianceRows, RequestDocumentsDialog } from '../compliance/ComplianceDocuments';

const TH = 'h-10 px-3 text-left text-xs font-medium text-ink-soft whitespace-nowrap';
const TD = 'h-12 px-3 text-sm';

// ---- Bank Information ----------------------------------------------------------

export function EntityBankTab({ entity, cases }: { entity: Entity; cases: CaseRecord[] }) {
  const increase = useClm((s) => s.increaseAccountLimit);
  const [sub, setSub] = useState<'owned' | 'related'>('owned');
  const [confirm, setConfirm] = useState(false);
  const accounts = cases
    .filter((c) => c.type === 'iban' && c.iban)
    .map((c) => ({ c, status: c.decision?.outcome === 'approved' ? 'Active' : c.decision?.outcome === 'rejected' ? 'Rejected' : 'Under review' }));
  return (
    <section className="rounded-xl border border-line bg-white p-3" data-tour="entity-bank">
      <div className="flex items-center gap-3 rounded-lg bg-surface-sunken px-3 py-2.5">
        <h3 className="flex-1 text-sm font-semibold">Bank accounts</h3>
        {entity.accountLimitIncreased ? (
          <Badge tone="blue">Account limit increased</Badge>
        ) : (
          <Button size="sm" onClick={() => setConfirm(true)}>
            Increase account limit
          </Button>
        )}
      </div>
      <div className="mt-3 flex gap-4 border-b border-line">
        {(['owned', 'related'] as const).map((k) => (
          <button key={k} type="button" onClick={() => setSub(k)} className={clsx('-mb-px border-b-2 px-1 pb-2 text-sm', sub === k ? 'border-ink font-medium' : 'border-transparent text-ink-muted')}>
            {k === 'owned' ? 'Owned accounts' : 'Related beneficiary accounts'}
          </button>
        ))}
      </div>
      {sub === 'owned' && accounts.length > 0 ? (
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full border-collapse">
            <thead className="bg-surface-sunken">
              <tr>
                {['Account title', 'Bank name', 'IBAN', 'Currency', 'Status', 'Case'].map((h) => (
                  <th key={h} className={TH}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {accounts.map(({ c, status }) => (
                <tr key={c.id} className="border-t border-line">
                  <td className={TD}>{c.iban!.accountName}</td>
                  <td className={TD}>{c.iban!.bankName}</td>
                  <td className={TD}>
                    <Masked value={c.iban!.iban} label="IBAN" />
                  </td>
                  <td className={TD}>SAR</td>
                  <td className={TD}>
                    <Badge tone={status === 'Active' ? 'green' : status === 'Rejected' ? 'red' : 'orange'}>{status}</Badge>
                  </td>
                  <td className={TD}>
                    <Link to={`/cases/${c.id}`} className="link">
                      {c.id}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="py-8">
          <EmptyState icon={<Landmark className="h-5 w-5" />} title="No bank accounts" body={sub === 'owned' ? 'Owned accounts added by the entity will appear here.' : 'Beneficiary accounts related to this entity will appear here.'} />
        </div>
      )}
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Increase account limit?"
        description="The entity will be allowed to have more than the default maximum of three active bank accounts."
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                increase(entity.id);
                setConfirm(false);
              }}
            >
              Increase limit
            </Button>
          </>
        }
      />
    </section>
  );
}

// ---- Cases -------------------------------------------------------------------

export function EntityCasesTab({ cases }: { cases: CaseRecord[] }) {
  const users = useUsers();
  const [q, setQ] = useState('');
  const [statuses, setStatuses] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const rows = useMemo(
    () =>
      cases
        .filter((c) => (!q.trim() || c.id.toLowerCase().includes(q.trim().toLowerCase())) && (!statuses.length || statuses.includes(c.status)) && (!types.length || types.includes(c.type)))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [cases, q, statuses, types],
  );
  return (
    <section className="rounded-xl border border-line bg-white p-3" data-tour="entity-cases">
      <div className="flex items-center gap-3 rounded-lg bg-surface-sunken px-3 py-2.5">
        <h3 className="flex-1 text-sm font-semibold">Cases</h3>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="flex h-9 w-64 items-center gap-2 rounded-md border border-line px-3">
          <Search className="h-4 w-4 text-ink-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by Case ID" className="w-full text-sm outline-none" />
        </label>
        <div className="w-52">
          <MultiSelect value={statuses} onChange={setStatuses} placeholder="Case status" options={STATUS_ORDER.map((s: CaseStatus) => ({ value: s, label: STATUS_LABEL[s] }))} />
        </div>
        <div className="w-60">
          <MultiSelect value={types} onChange={setTypes} placeholder="Case type" options={(Object.keys(CASE_TYPE_META) as CaseType[]).map((t) => ({ value: t, label: CASE_TYPE_META[t].label }))} />
        </div>
      </div>
      <div className="mt-3 overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse">
          <thead className="bg-surface-sunken">
            <tr>
              {['Case ID', 'Case Type', 'Status', 'Assignee', 'Created Date'].map((h) => (
                <th key={h} className={TH}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const u = users.find((x) => x.id === c.assigneeId);
              return (
                <tr key={c.id} className="border-t border-line" data-entity-case={c.id}>
                  <td className={TD}>
                    <Link to={`/cases/${c.id}`} className="font-medium underline" data-tour={`entity-case-${c.id}`}>
                      {c.id}
                    </Link>
                  </td>
                  <td className={TD}>
                    <CaseTypeBadge type={c.type} />
                  </td>
                  <td className={TD}>{c.status === 'closed' ? <ResolutionBadge c={c} /> : <Badge tone={STATUS_TONE[c.status] === 'neutral' ? 'gray' : STATUS_TONE[c.status]}>{STATUS_LABEL[c.status]}</Badge>}</td>
                  <td className={TD}>
                    <span className="flex items-center gap-2">
                      <Avatar user={u} size="sm" />
                      <span className={clsx(!u && 'text-ink-muted')}>{u?.name ?? 'Unassigned'}</span>
                    </span>
                  </td>
                  <td className={TD}>{fmtDateTime(c.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState title="No cases" body={cases.length ? 'No case matches the filters.' : 'This entity has no CLM cases yet.'} />}
      </div>
    </section>
  );
}

// ---- Documents -----------------------------------------------------------------

function UploadDialog({ dd, onClose }: { dd: CaseRecord; onClose: () => void }) {
  const upload = useClm((s) => s.uploadDocument);
  const [type, setType] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [touched, setTouched] = useState(false);
  return (
    <Dialog
      open
      onClose={onClose}
      title="Upload a Document"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              setTouched(true);
              if (!type || !file) return;
              upload(dd.id, type, file);
              onClose();
            }}
          >
            Upload
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormField label="Document Type" required error={touched && !type ? 'Select a document type.' : undefined}>
          <Select value={type} onChange={setType} invalid={touched && !type} placeholder="Select a type" options={DOCUMENT_TYPES.map((t) => ({ value: t, label: t }))} />
        </FormField>
        <FormField label="Document" required error={touched && !file ? 'Choose a file to upload.' : undefined}>
          <FileInput file={file} onChange={setFile} invalid={touched && !file} />
        </FormField>
      </div>
    </Dialog>
  );
}

export function EntityDocumentsTab({ entity, cases, dd }: { entity: Entity; cases: CaseRecord[]; dd?: CaseRecord }) {
  const users = useUsers();
  const archive = useClm((s) => s.archiveDocument);
  const [upload, setUpload] = useState(false);
  const [request, setRequest] = useState(false);
  const [borrower, setBorrower] = useState(false);
  const [toArchive, setToArchive] = useState<string | null>(null);
  const archived = new Set(entity.archivedDocIds ?? []);
  const docs = cases.flatMap((c) => c.documents.map((d) => ({ ...d, caseId: c.id }))).filter((d) => !archived.has(d.id));
  const uploader = (id: string) => (id === 'system' ? 'System' : id === 'borrower' ? 'Borrower' : (users.find((u) => u.id === id)?.name ?? '-'));
  return (
    <section className="rounded-xl border border-line bg-white p-3" data-tour="entity-documents">
      <div className="flex items-center gap-2 rounded-lg bg-surface-sunken px-3 py-2.5">
        <h3 className="flex-1 text-sm font-semibold">Documents</h3>
        {(entity.borrowerTasks?.length ?? 0) > 0 && (
          <Button size="sm" variant="ghost" onClick={() => setBorrower(true)}>
            <MonitorSmartphone className="h-3.5 w-3.5" />
            Borrower side
          </Button>
        )}
        <Button size="sm" onClick={() => setUpload(true)} disabled={!dd} title={dd ? undefined : 'Uploads are stored on the entity’s Due Diligence case. Create one first.'}>
          <Plus className="h-3.5 w-3.5" />
          Upload Document
        </Button>
        <Button size="sm" onClick={() => setRequest(true)} data-tour="entity-request-docs">
          <Send className="h-3.5 w-3.5" />
          Request documents
        </Button>
      </div>
      <div className="mt-3 overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse">
          <thead className="bg-surface-sunken">
            <tr>
              {['Document Name', 'Document Type', 'Upload By', 'Status', 'Last updated', 'Actions'].map((h) => (
                <th key={h} className={TH}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <ComplianceRows requests={entity.complianceRequests ?? []} />
            {docs.map((d) => (
              <tr key={d.id} className="border-t border-line" data-entity-doc={d.id}>
                <td className="h-12 max-w-[220px] truncate px-3 text-sm" title={d.name}>
                  {d.name}
                </td>
                <td className={TD}>{d.type}</td>
                <td className={TD}>{uploader(d.uploadedById)}</td>
                <td className={TD}>
                  <Badge tone="green">Uploaded</Badge>
                </td>
                <td className={TD}>{fmtDateTime(d.uploadedAt)}</td>
                <td className={TD}>
                  <span className="flex items-center gap-1.5">
                    <FileActions file={d.file} />
                    <button type="button" onClick={() => setToArchive(d.id)} aria-label={`Archive ${d.name}`} title="Archive document" className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white hover:bg-surface-sunken">
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {docs.length === 0 && !(entity.complianceRequests ?? []).length && <EmptyState title="No documents yet" />}
      </div>
      {upload && dd && <UploadDialog dd={dd} onClose={() => setUpload(false)} />}
      {request && <RequestDocumentsDialog entity={entity} caseId={dd?.status !== 'closed' ? dd?.id : undefined} onClose={() => setRequest(false)} />}
      {borrower && <BorrowerPreview entityId={entity.id} onClose={() => setBorrower(false)} />}
      <Dialog
        open={!!toArchive}
        onClose={() => setToArchive(null)}
        title="Archive document?"
        description="The document is removed from the active list. It stays in the entity's records for audit."
        footer={
          <>
            <Button onClick={() => setToArchive(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                archive(entity.id, toArchive!);
                setToArchive(null);
              }}
            >
              Archive
            </Button>
          </>
        }
      />
    </section>
  );
}
