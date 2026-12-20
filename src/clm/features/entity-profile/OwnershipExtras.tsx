// Entity Profile → Ownership & Management: Wathq snapshots and Change history (BRD UC002).

import { useState } from 'react';
import { FileClock, History } from 'lucide-react';
import type { CaseRecord, Entity } from '@/domain/types';
import { SectionCard } from '@/clm/components/ui/Card';
import { Badge } from '@/clm/components/ui/Badge';
import { fmtDateTime } from '@/clm/format';

function NoData({ icon }: { icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-4 text-sm text-ink-muted">
      {icon}
      No data
    </div>
  );
}

export function WathqSnapshotsSection({ entity }: { entity: Entity }) {
  const snaps = entity.wathqSnapshots ?? [];
  const [open, setOpen] = useState<string | null>(null);
  return (
    <SectionCard id="wathq-snapshots" title="Wathq snapshots" subtitle={snaps.length ? 'Every Wathq retrieval is kept, newest first.' : undefined}>
      {snaps.length === 0 ? (
        <NoData icon={<FileClock className="h-6 w-6" />} />
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {snaps.map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => setOpen(open === s.id ? null : s.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-surface-sunken">
                <span className="flex-1">
                  <span className="bidi block font-medium">{entity.nameAr}</span>
                  <span className="block text-xs text-ink-muted">
                    {fmtDateTime(s.at)} · {s.trigger}
                  </span>
                </span>
                <Badge tone={s.status === 'Success' ? 'green' : 'red'}>{s.status}</Badge>
              </button>
              {open === s.id && s.owners.length > 0 && (
                <table className="w-full border-t border-line text-sm">
                  <thead className="bg-surface-sunken text-left text-xs">
                    <tr>
                      <th className="h-8 px-3 font-medium">Name</th>
                      <th className="h-8 px-3 font-medium">Role</th>
                      <th className="h-8 px-3 font-medium">Percentage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.owners.map((o) => (
                      <tr key={o.id} className="border-t border-line">
                        <td className="bidi h-9 px-3">{o.name}</td>
                        <td className="px-3">{o.role}</td>
                        <td className="px-3">{o.ownership !== undefined ? `${o.ownership} %` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

/** Changes detected between Wathq responses. In the trainer these come from Change of Circumstance cases. */
export function ChangeHistorySection({ cases }: { cases: CaseRecord[] }) {
  const rows = cases.filter((c) => c.coc).flatMap((c) => c.coc!.ownershipChanges.map((o) => ({ ...o, caseId: c.id })));
  return (
    <SectionCard id="change-history" title="Change history" subtitle="Detected by comparing each new Wathq response with the previous successful one">
      {rows.length === 0 ? (
        <NoData icon={<History className="h-6 w-6" />} />
      ) : (
        <table className="w-full overflow-hidden rounded-lg border border-line text-sm">
          <thead className="bg-surface-sunken text-left text-xs">
            <tr>
              <th className="h-9 px-3 font-medium">Changed information</th>
              <th className="h-9 px-3 font-medium">Previous value</th>
              <th className="h-9 px-3 font-medium">Updated value</th>
              <th className="h-9 px-3 font-medium">Change date</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-line">
                <td className="h-10 px-3">
                  {r.changeType} · <span className="bidi">{r.name}</span>
                </td>
                <td className="px-3 text-ink-muted">{r.previous}</td>
                <td className="px-3">{r.next}</td>
                <td className="px-3">{fmtDateTime(r.at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </SectionCard>
  );
}
