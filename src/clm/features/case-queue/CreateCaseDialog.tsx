// DF-4962 Manually create a Due Diligence case. Layout and messages follow the Sandbox implementation.

import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Building2, ChevronRight, CircleAlert, CircleCheck, Search, X } from 'lucide-react';
import { ddCaseFor, useClm, useUsers } from '@/store/caseStore';
import { Dialog } from '@/clm/components/ui/Dialog';
import { Button } from '@/clm/components/ui/Button';
import { Badge } from '@/clm/components/ui/Badge';
import { Popover } from '@/clm/components/ui/Popover';
import { Select } from '@/clm/components/ui/Select';
import { FormField } from '@/clm/components/ui/misc';
import { fmtDateTime } from '@/clm/format';
import { STATUS_LABEL } from '@/domain/transitions';
import { ResolutionBadge } from '../case-shared/caseControls';

export function CreateCaseDialog({ onClose }: { onClose: () => void }) {
  const entities = useClm((s) => s.entities);
  const cases = useClm((s) => s.cases);
  const users = useUsers();
  const create = useClm((s) => s.createCaseManually);
  const navigate = useNavigate();
  const [entityId, setEntityId] = useState<string>();
  const [q, setQ] = useState('');
  const [touched, setTouched] = useState(false);
  const entity = entities.find((e) => e.id === entityId);
  const existing = entityId ? ddCaseFor(cases, entityId) : undefined;
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return entities.filter((e) => [e.nameAr, e.nameEn ?? '', e.id, e.cr, e.unified].some((v) => v.toLowerCase().includes(s))).slice(0, 8);
  }, [entities, q]);

  const submit = () => {
    setTouched(true);
    if (!entityId || existing) return;
    const id = create(entityId);
    if (!id) return;
    onClose();
    navigate(`/cases/${id}`);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      tour="create-case-dialog"
      title="Create case"
      description="Manually open a case for a registered entity."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={!entityId || !!existing} data-tour="create-case-submit">
            Create case
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormField label="Entity" required error={touched && !entityId ? 'Select an entity.' : undefined}>
          {entity ? (
            <div className="flex items-start gap-3 rounded-lg border border-line p-3" data-tour="create-case-entity-card">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-surface-sunken">
                <Building2 className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="bidi truncate text-sm font-semibold">
                  {entity.nameAr} - {entity.unified}
                </div>
                <div className="text-xs text-ink-muted">
                  ID {entity.id} · CR {entity.cr}
                </div>
                <div className="mt-1.5 flex gap-1.5">
                  <Badge tone="neutral">{entity.onboardingProduct ?? 'Crowdfunding'}</Badge>
                  {entity.onboarding && entity.onboarding.done >= entity.onboarding.total ? (
                    <Badge tone="green">Onboarding complete</Badge>
                  ) : (
                    <Badge tone="orange">
                      Onboarding {entity.onboarding?.done ?? 0}/{entity.onboarding?.total ?? 4}
                    </Badge>
                  )}
                </div>
              </div>
              <button type="button" aria-label="Clear entity" onClick={() => setEntityId(undefined)} className="rounded p-1 text-ink-muted hover:bg-surface-sunken hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Popover
              width="trigger"
              onOpenChange={(o) => !o && setQ('')}
              trigger={({ toggle, ref, open }) => (
                <button
                  ref={ref}
                  type="button"
                  onClick={toggle}
                  data-tour="create-case-entity"
                  className={clsx('flex h-9 w-full items-center justify-between rounded-md border bg-white px-3 text-sm', touched && !entityId ? 'border-red-500' : 'border-line', open && 'border-ink/40')}
                >
                  <span className="text-ink-faint">Select entity</span>
                  <ChevronRight className={clsx('h-4 w-4 text-ink-muted transition-transform', open ? '-rotate-90' : 'rotate-90')} />
                </button>
              )}
            >
              {(close) => (
                <div>
                  <div className="flex items-center gap-2 border-b border-line px-3 py-2">
                    <Search className="h-3.5 w-3.5 text-ink-muted" />
                    <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by entity name, ID or CR" className="w-full bg-transparent text-sm outline-none placeholder:text-ink-faint" data-tour="create-case-search" />
                  </div>
                  <div className="max-h-64 overflow-auto py-1">
                    {results.length === 0 && <div className="px-3 py-4 text-center text-sm text-ink-muted">No results found.</div>}
                    {results.map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => {
                          setEntityId(e.id);
                          close();
                        }}
                        className="block w-full px-3 py-2 text-left hover:bg-surface-sunken"
                        data-entity-option={e.id}
                      >
                        <span className="bidi block truncate text-sm">
                          {e.nameAr} - {e.unified}
                        </span>
                        <span className="block text-xs text-ink-muted">
                          ID {e.id} · CR {e.cr}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Popover>
          )}
        </FormField>

        <FormField label="Case type" required>
          <Select value="edd" onChange={() => undefined} options={[{ value: 'edd', label: 'Due Diligence' }]} />
        </FormField>

        {entity && existing && (
          <div className="space-y-3" data-tour="create-case-duplicate">
            <div className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2.5">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <div className="text-sm">
                <div className="font-medium text-red-700">A Due Diligence case already exists</div>
                <div className="text-ink-soft">Only one DD case is allowed per entity, including closed cases.</div>
              </div>
            </div>
            <Link to={`/cases/${existing.id}`} onClick={onClose} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5 hover:bg-surface-sunken">
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-sm font-semibold underline">{existing.id}</span>
                  <Badge tone="gray">{STATUS_LABEL[existing.status]}</Badge>
                  <ResolutionBadge c={existing} />
                </span>
                <span className="mt-0.5 block truncate text-xs text-ink-muted">
                  Created {fmtDateTime(existing.createdAt)} · {users.find((u) => u.id === existing.createdById)?.name ?? 'System'}
                </span>
              </span>
              <span className="flex items-center gap-1 text-xs text-ink-muted">
                Open case <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        )}
        {entity && !existing && (
          <div className="flex items-start gap-2.5 rounded-lg border border-green-300 bg-green-50 px-3 py-2.5" data-tour="create-case-allowed">
            <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-green-700" />
            <div className="text-sm">
              <div className="font-medium text-green-700">No Due Diligence case exists for this entity</div>
              <div className="text-ink-soft">You can create one.</div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
