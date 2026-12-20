// Entity Profile right rail: Entity Flags, Entity Warnings, Entity Consent, Recent activity (BRD UC001 / UC007).

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Flag } from 'lucide-react';
import clsx from 'clsx';
import type { CaseRecord, Entity, EntityEvent } from '@/domain/types';
import { amlOverall } from '@/domain/eddRules';
import { CASE_TYPE_META } from '@/mock/masterData';
import { useUsers } from '@/store/caseStore';
import { RailCard } from '@/clm/components/ui/Card';
import { Badge } from '@/clm/components/ui/Badge';
import { Drawer } from '@/clm/components/ui/Dialog';
import { fmtDateTime } from '@/clm/format';

function Empty({ icon }: { icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-3 text-sm text-ink-muted">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-line">{icon}</span>
      No data
    </div>
  );
}

export function EntityFlagsCard({ entity }: { entity: Entity }) {
  const users = useUsers();
  const flags = entity.flags ?? [];
  return (
    <RailCard id="entity-flags" title="Entity Flags">
      {flags.length === 0 ? (
        <Empty icon={<Flag className="h-5 w-5" />} />
      ) : (
        <ul className="divide-y divide-line">
          {flags.map((f) => (
            <li key={f.id} className="py-2 text-sm">
              <div className="flex items-center gap-2">
                <Flag className="h-3.5 w-3.5 text-orange-600" />
                <span className="font-medium">{f.type}</span>
              </div>
              <p className="mt-0.5 text-xs text-ink-soft">{f.reason}</p>
              <p className="mt-0.5 text-2xs text-ink-muted">
                {users.find((u) => u.id === f.byId)?.name ?? 'Admin'} · {fmtDateTime(f.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </RailCard>
  );
}

/** Warnings that need admin attention, derived from live case data. */
export function entityWarnings(entity: Entity, cases: CaseRecord[]): { text: string; caseId?: string }[] {
  const out: { text: string; caseId?: string }[] = [];
  if (entity.blocked) out.push({ text: 'Entity is blocked — its users cannot access the platform.' });
  for (const c of cases) {
    if (c.status === 'closed') continue;
    if (c.type === 'edd' && amlOverall(c.edd.aml.parties) === 'pending_review') out.push({ text: 'AML screening result pending action.', caseId: c.id });
    if (c.type === 'zatca_expiry') out.push({ text: 'ZATCA certificate expired.', caseId: c.id });
    if (c.type === 'license_expiry') out.push({ text: 'An activity license has expired.', caseId: c.id });
    if (c.type === 'coc') out.push({ text: 'Changes detected in registered company data.', caseId: c.id });
  }
  return out;
}

export function EntityWarningsCard({ entity, cases }: { entity: Entity; cases: CaseRecord[] }) {
  const list = entityWarnings(entity, cases);
  return (
    <RailCard id="entity-warnings" title="Entity Warnings">
      {list.length === 0 ? (
        <Empty icon={<AlertTriangle className="h-5 w-5" />} />
      ) : (
        <ul className="divide-y divide-line">
          {list.map((w, i) => (
            <li key={i} className="flex items-start gap-2 py-2 text-sm">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600" />
              <span>
                {w.text}
                {w.caseId && (
                  <Link to={`/cases/${w.caseId}`} className="link ml-1 text-xs">
                    {w.caseId}
                  </Link>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </RailCard>
  );
}

export function EntityConsentCard({ dd }: { dd?: CaseRecord }) {
  if (!dd) {
    return (
      <RailCard id="entity-consent" title="Entity Consent">
        <p className="text-sm text-ink-muted">No consents recorded yet.</p>
      </RailCard>
    );
  }
  const { consents } = dd.edd;
  return (
    <RailCard id="entity-consent" title="Entity Consent" subtitle={`Accepted together · ${fmtDateTime(consents.acceptedAt)}`}>
      <ul className="divide-y divide-line">
        {consents.items.map((i) => (
          <li key={i.type} className="flex items-center gap-2 py-2">
            <CheckCircle2 className={clsx('h-4 w-4', i.status === 'accepted' ? 'text-green-700' : 'text-ink-faint')} />
            <span className="flex-1 text-sm font-medium">{i.type}</span>
            <Badge tone={i.status === 'accepted' ? 'green' : 'orange'}>{i.status === 'accepted' ? 'Accepted' : 'Pending'}</Badge>
          </li>
        ))}
      </ul>
    </RailCard>
  );
}

/** Significant entity events (UC007), newest first. Case events come from the same case records as the queue. */
export function entityEvents(entity: Entity, cases: CaseRecord[]): EntityEvent[] {
  const fromCases: EntityEvent[] = cases.flatMap((c) => {
    const label = CASE_TYPE_META[c.type].label;
    const ev: EntityEvent[] = [{ id: `${c.id}-open`, at: c.createdAt, title: `${label} case ${c.id} opened`, category: 'Cases' }];
    if (c.closedAt) ev.push({ id: `${c.id}-close`, at: c.closedAt, title: `${label} case ${c.id} closed as ${c.resolution === 'approved' ? 'Approved' : 'Rejected'}`, category: 'Cases' });
    if (c.type === 'edd' && c.edd.signing.savedAt) ev.push({ id: `${c.id}-sign`, at: c.edd.signing.savedAt, title: 'Authorized Signatory Updated', category: 'Ownership' });
    return ev;
  });
  const reqs: EntityEvent[] = (entity.complianceRequests ?? []).filter((r) => r.uploadedAt).map((r) => ({ id: r.id, at: r.uploadedAt!, title: `${r.docType} uploaded`, category: 'Documents' }));
  return [...(entity.events ?? []), ...fromCases, ...reqs].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export function RecentActivityCard({ entity, cases }: { entity: Entity; cases: CaseRecord[] }) {
  const [all, setAll] = useState(false);
  const events = entityEvents(entity, cases);
  const Row = ({ e }: { e: EntityEvent }) => (
    <li className="py-2">
      <div className="text-sm font-medium">{e.title}</div>
      <div className="text-xs text-ink-muted">
        {e.category} · {fmtDateTime(e.at)}
      </div>
    </li>
  );
  return (
    <RailCard
      id="recent-activity"
      title="Recent activity"
      aside={
        events.length > 5 && (
          <button type="button" onClick={() => setAll(true)} className="text-xs font-medium text-blue-700 hover:underline">
            View all
          </button>
        )
      }
    >
      {events.length === 0 ? (
        <p className="text-sm text-ink-muted">No activity yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {events.slice(0, 5).map((e) => (
            <Row key={e.id} e={e} />
          ))}
        </ul>
      )}
      <Drawer open={all} onClose={() => setAll(false)} title="Entity activities">
        <ul className="divide-y divide-line">
          {events.map((e) => (
            <Row key={e.id} e={e} />
          ))}
        </ul>
      </Drawer>
    </RailCard>
  );
}
