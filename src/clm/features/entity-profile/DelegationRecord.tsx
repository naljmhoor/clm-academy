// User profile → Delegation & permissions → Delegation record (BRD Phase III UC008 Register External Delegation).
// Shows the user's delegations; when none is active, offers "Add delegation", which opens the
// "Register external delegation" drawer (layout from the reference design).

import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Check, FileText, Minus, Plus, Trash2 } from 'lucide-react';
import type { DelegationRecord, Entity, FileRef } from '@/domain/types';
import { permissionParent, SYSTEM_PERMISSIONS, type PermissionNode } from '@/mock/masterData';
import { ddCaseFor, makeFileRef, useClm } from '@/store/caseStore';
import { SectionCard } from '@/clm/components/ui/Card';
import { Badge } from '@/clm/components/ui/Badge';
import { Button } from '@/clm/components/ui/Button';
import { Drawer } from '@/clm/components/ui/Dialog';
import { MultiSelect, Select } from '@/clm/components/ui/Select';
import { EmptyState, FileInput, FormField } from '@/clm/components/ui/misc';
import { fileExt, fmtDate, fmtDateTime, fmtSize } from '@/clm/format';
import { FileActions } from '../case-workspace/dialogs/documents';
import { entityUsers, type EntityUser } from './users';

/** Primary (legal document) permissions offered in the reference design. */
export const DELEGATION_PRIMARY = [
  { id: 'facility_contract', label: 'Facility Contract' },
  { id: 'promissory_note', label: 'Company Promissory Note' },
  { id: 'assignment_of_proceeds', label: 'Assignment of Proceeds' },
  { id: 'non_objection_letter', label: 'Non-Objection Letter' },
];
const flat = (n: PermissionNode): string[] => [n.id, ...(n.children ?? []).flatMap(flat)];
const ALL_SYSTEM = SYSTEM_PERMISSIONS.flatMap((g) => g.items.flatMap(flat));
export const DELEGATION_TOTAL = DELEGATION_PRIMARY.length + ALL_SYSTEM.length;

const today = () => new Date().toISOString().slice(0, 10);
export const isActiveDelegation = (d: DelegationRecord) => d.startDate <= today() && (!d.endDate || d.endDate >= today());

function Box({ on, partial, onClick, label, disabled }: { on: boolean; partial?: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={partial ? 'mixed' : on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={clsx('flex h-4 w-4 shrink-0 items-center justify-center rounded border', on || partial ? 'border-ink bg-ink text-white' : 'border-neutral-300 bg-white')}
    >
      {on && <Check className="h-3 w-3" />}
      {!on && partial && <Minus className="h-3 w-3" />}
    </button>
  );
}

function FileRowCard({ file, onRemove }: { file: FileRef; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5">
      <FileText className="h-4 w-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{file.name}</div>
        <div className="text-xs text-ink-muted">
          {fileExt(file.name)} · {fmtSize(file.sizeKb)} · {fmtDateTime(file.uploadedAt)}
        </div>
      </div>
      <FileActions file={file} />
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${file.name}`} className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white hover:bg-surface-sunken">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function RegisterDelegationDrawer({ entity, user, onClose }: { entity: Entity; user: EntityUser; onClose: () => void }) {
  const cases = useClm((s) => s.cases);
  const register = useClm((s) => s.registerExternalDelegation);
  const dd = ddCaseFor(cases, entity.id);
  const delegatorOptions = useMemo(
    () => entityUsers(entity, dd).filter((u) => u.id !== user.id && u.status !== 'Deactivated').map((u) => ({ value: u.id, label: u.name, hint: u.designation })),
    [entity, dd, user.id],
  );
  const archived = new Set(entity.archivedDocIds ?? []);
  const docs = cases.filter((c) => c.entityId === entity.id).flatMap((c) => c.documents).filter((d) => !archived.has(d.id));

  const [delegators, setDelegators] = useState<string[]>([]);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [mode, setMode] = useState<'existing' | 'upload'>('existing');
  const [docId, setDocId] = useState('');
  const [file, setFile] = useState<FileRef | null>(null);
  const [primary, setPrimary] = useState<string[]>([]);
  const [system, setSystem] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);

  const total = primary.length + system.length;
  const allOn = total === DELEGATION_TOTAL;
  const errs = {
    delegators: !delegators.length ? 'Select at least one delegator.' : undefined,
    start: !start ? 'Delegation date is required.' : undefined,
    end: end && start && end < start ? 'Expiry date can’t be before the delegation date.' : undefined,
    doc: mode === 'existing' ? (!docId ? 'Select the delegation document.' : undefined) : !file ? 'Upload the delegation document.' : undefined,
    perms: total === 0 ? 'Select at least one permission.' : undefined,
  };
  const show = (k: keyof typeof errs) => (touched ? errs[k] : undefined);
  const selectedDoc = docs.find((d) => d.id === docId);

  const toggleSystem = (n: PermissionNode) => {
    if (system.includes(n.id)) {
      const drop = new Set(flat(n));
      setSystem(system.filter((x) => !drop.has(x)));
    } else {
      const parent = permissionParent(n.id);
      setSystem([...new Set([...system, n.id, ...(parent ? [parent.id] : [])])]);
    }
  };
  const Item = ({ n, depth }: { n: PermissionNode; depth: number }) => (
    <>
      <label className="flex items-center gap-2 py-0.5 text-sm" style={{ paddingLeft: depth * 22 }}>
        <Box on={system.includes(n.id)} onClick={() => toggleSystem(n)} label={n.label} />
        {n.label}
      </label>
      {n.children?.map((c) => <Item key={c.id} n={c} depth={depth + 1} />)}
    </>
  );

  return (
    <Drawer open onClose={onClose} title="Register external delegation">
      <div className="space-y-5" data-tour="register-delegation-drawer">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Delegation details</h3>
          <FormField label="Delegator(s)" required error={show('delegators')}>
            <div data-tour="delegation-delegators">
              <MultiSelect value={delegators} onChange={setDelegators} options={delegatorOptions} invalid={!!show('delegators')} placeholder="Select delegators" />
            </div>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Delegation date" required error={show('start')} htmlFor="dl-start">
              <input id="dl-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} className={clsx('h-9 w-full rounded-md border px-3 text-sm outline-none', show('start') ? 'border-red-500' : 'border-line')} />
            </FormField>
            <FormField label="Expiry date" error={show('end')} htmlFor="dl-end">
              <input id="dl-end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} className={clsx('h-9 w-full rounded-md border px-3 text-sm outline-none', show('end') ? 'border-red-500' : 'border-line')} />
            </FormField>
          </div>
        </section>

        <section className="space-y-3 border-t border-line pt-4">
          <h3 className="text-sm font-semibold">Delegation document</h3>
          <div className="flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <Box on={mode === 'existing'} onClick={() => setMode('existing')} label="Select existing entity document" />
              Select existing entity document
            </label>
            <label className="flex items-center gap-2">
              <Box on={mode === 'upload'} onClick={() => setMode('upload')} label="Upload new document" />
              Upload new document
            </label>
          </div>
          {mode === 'existing' ? (
            <FormField label="Entity document" required error={show('doc')}>
              {selectedDoc ? (
                <FileRowCard file={selectedDoc.file} onRemove={() => setDocId('')} />
              ) : (
                <div data-tour="delegation-document">
                  <Select value={docId} onChange={setDocId} invalid={!!show('doc')} placeholder={docs.length ? 'Select a document' : 'No documents on this entity yet'} options={docs.map((d) => ({ value: d.id, label: d.name, hint: d.type }))} />
                </div>
              )}
            </FormField>
          ) : (
            <FormField label="Delegation document" required error={show('doc')}>
              {file ? <FileRowCard file={file} onRemove={() => setFile(null)} /> : <FileInput invalid={!!show('doc')} accept=".pdf,.png,.jpg" onChange={(f) => f && setFile(makeFileRef(f))} />}
              <p className="mt-1 text-xs text-ink-muted">Saved with the company documents as a Delegation Document and linked to this record.</p>
            </FormField>
          )}
        </section>

        <section className="space-y-3 border-t border-line pt-4" data-tour="delegation-permissions">
          <h3 className="text-sm font-semibold">Permissions</h3>
          <label className="flex items-center gap-2 text-sm">
            <Box
              on={allOn}
              partial={total > 0 && !allOn}
              onClick={() => {
                if (allOn) {
                  setPrimary([]);
                  setSystem([]);
                } else {
                  setPrimary(DELEGATION_PRIMARY.map((p) => p.id));
                  setSystem(ALL_SYSTEM);
                }
              }}
              label="Select all permissions"
            />
            Select all permissions
          </label>
          {show('perms') && <p className="text-xs text-red-600">{show('perms')}</p>}
          <div className="rounded-lg border border-line p-3">
            <div className="mb-1.5 text-sm font-semibold">Primary permissions</div>
            {DELEGATION_PRIMARY.map((p) => (
              <label key={p.id} className="flex items-center gap-2 py-0.5 text-sm">
                <Box on={primary.includes(p.id)} onClick={() => setPrimary(primary.includes(p.id) ? primary.filter((x) => x !== p.id) : [...primary, p.id])} label={p.label} />
                {p.label}
              </label>
            ))}
          </div>
          {SYSTEM_PERMISSIONS.map((g) => (
            <div key={g.id} className="rounded-lg border border-line p-3">
              <div className="mb-1.5 text-sm font-semibold">{g.label}</div>
              {g.items.map((i) => (
                <Item key={i.id} n={i} depth={0} />
              ))}
            </div>
          ))}
        </section>

        <div className="sticky -bottom-6 -mx-4 flex justify-end gap-2 border-t border-line bg-white px-4 pb-9 pt-3">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            data-tour="register-delegation-submit"
            onClick={() => {
              setTouched(true);
              if (Object.values(errs).some(Boolean)) return;
              register(entity.id, user.id, { delegatorIds: delegators, startDate: start, endDate: end || undefined, primary, system, existingDocId: mode === 'existing' ? docId : undefined, newFile: mode === 'upload' ? (file ?? undefined) : undefined });
              onClose();
            }}
          >
            Register delegation
          </Button>
        </div>
      </div>
    </Drawer>
  );
}

function RecordView({ d }: { d: DelegationRecord }) {
  const total = d.primary.length + d.system.length;
  return (
    <div className="space-y-3 px-1" data-tour="delegation-record-active">
      <div className="grid grid-cols-3 gap-4">
        <div>
          <div className="label">Delegator(s)</div>
          <div className="bidi mt-1 text-sm">{d.delegatorNames.join('، ')}</div>
        </div>
        <div>
          <div className="label">Delegation period</div>
          <div className="mt-1 text-sm">
            {fmtDate(d.startDate)} – {d.endDate ? fmtDate(d.endDate) : 'No expiry'}
          </div>
        </div>
        <div>
          <div className="label">Delegated permissions</div>
          <div className="mt-1 text-sm">{total === DELEGATION_TOTAL ? `All permissions (${total})` : `${total} permission${total === 1 ? '' : 's'}`}</div>
        </div>
      </div>
      <div>
        <div className="label mb-1.5">Delegation document</div>
        <FileRowCard file={d.document} />
      </div>
    </div>
  );
}

export function DelegationRecordSection({ entity, user }: { entity: Entity; user: EntityUser }) {
  const [open, setOpen] = useState(false);
  const records = user.delegations ?? [];
  const active = records.filter(isActiveDelegation);
  const past = records.filter((d) => !isActiveDelegation(d));
  return (
    <SectionCard
      id="delegation-record"
      title="Delegation record"
      titleAside={active.length > 0 && <Badge tone="green">Active · {active[0].source}</Badge>}
      actions={
        active.length === 0 && (
          <Button size="sm" onClick={() => setOpen(true)} data-tour="add-delegation">
            <Plus className="h-3.5 w-3.5" />
            Add delegation
          </Button>
        )
      }
    >
      {active.length > 0 ? (
        <div className="space-y-4">
          {active.map((d) => (
            <RecordView key={d.id} d={d} />
          ))}
        </div>
      ) : (
        <EmptyState title="No active delegation" body="Register an external delegation to give this user delegated permission." />
      )}
      {past.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <div className="label mb-2">Previous delegations</div>
          {past.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-1 text-sm">
              <span className="bidi">{d.delegatorNames.join('، ')}</span>
              <span className="text-xs text-ink-muted">
                {fmtDate(d.startDate)} – {d.endDate ? fmtDate(d.endDate) : '—'} · <Badge tone="gray">Expired</Badge>
              </span>
            </div>
          ))}
        </div>
      )}
      {open && <RegisterDelegationDrawer entity={entity} user={user} onClose={() => setOpen(false)} />}
    </SectionCard>
  );
}
