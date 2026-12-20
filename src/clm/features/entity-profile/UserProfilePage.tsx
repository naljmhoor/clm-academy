// Entity Profile → User profile (BRD UC004), tabs as in the Sandbox: Overview · Delegation & permissions ·
// Associated accounts · History log. More actions: Edit user information, Deactivate / Reactivate user.

import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CircleAlert, MoreHorizontal, Pencil, UserCheck, UserX } from 'lucide-react';
import { ddCaseFor, useClm, useEntity, useUsers } from '@/store/caseStore';
import { useBreadcrumbs } from '@/clm/components/layout/crumbs';
import { RailCard, RailRow, SectionCard } from '@/clm/components/ui/Card';
import { Badge } from '@/clm/components/ui/Badge';
import { Button } from '@/clm/components/ui/Button';
import { Dialog } from '@/clm/components/ui/Dialog';
import { Popover, MenuList } from '@/clm/components/ui/Popover';
import { EmptyState, UnderlineTabs } from '@/clm/components/ui/misc';
import { fmtDateTime } from '@/clm/format';
import { ALL_SYSTEM_PERMISSIONS } from '@/mock/masterData';
import { PermissionTree } from '../case-workspace/lifecycle/AuthorizationSections';
import { Masked } from '../case-workspace/lifecycle/shared';
import { EditUserDialog } from './EntityUsersTab';
import { entityUsers, STATUS_TONE } from './users';

type Tab = 'overview' | 'delegation' | 'associated' | 'history';
const TABS: { value: Tab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'delegation', label: 'Delegation & permissions' },
  { value: 'associated', label: 'Associated accounts' },
  { value: 'history', label: 'History log' },
];

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="label">{label}</dt>
      <dd className="bidi mt-1 text-sm">{children ?? '-'}</dd>
    </div>
  );
}

export function UserProfilePage() {
  const { entityId, userId } = useParams();
  const entity = useEntity(entityId);
  const cases = useClm((s) => s.cases);
  const users = useUsers();
  const update = useClm((s) => s.updateEntityUser);
  const dd = entityId ? ddCaseFor(cases, entityId) : undefined;
  const user = useMemo(() => (entity ? entityUsers(entity, dd).find((u) => u.id === userId) : undefined), [entity, dd, userId]);
  const [params, setParams] = useSearchParams();
  const tab = (TABS.find((t) => t.value === params.get('tab'))?.value ?? 'overview') as Tab;
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [perms, setPerms] = useState<string[] | null>(null);
  useBreadcrumbs([{ label: 'Entities', to: '/entities' }, { label: entity?.nameAr ?? '', to: `/entities/${entityId}?tab=users` }, { label: 'Users' }, { label: user?.name ?? '' }]);

  if (!entity || !user) return <EmptyState icon={<CircleAlert className="h-5 w-5" />} title="User not found" body={<Link to={`/entities/${entityId}?tab=users`} className="link">Back to the entity</Link>} />;
  const deactivated = user.status === 'Deactivated';
  const granted = user.permissions ?? [];

  return (
    <div className="px-6 py-6">
      <div className="flex items-start gap-3" data-tour="user-header">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="bidi text-2xl font-semibold">{user.name}</h1>
            <Badge tone={STATUS_TONE[user.status]}>{user.status}</Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            User ID <span className="font-medium text-ink">USR-{user.id.replace(/\D/g, '').slice(-6) || '000000'}</span>
          </p>
        </div>
        <Popover
          align="end"
          trigger={({ toggle, ref }) => (
            <button ref={ref} type="button" onClick={toggle} aria-label="More actions" className="flex h-9 w-9 items-center justify-center rounded-md border border-line bg-white hover:bg-surface-sunken" data-tour="user-more-actions">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          )}
        >
          {(close) => (
            <MenuList
              close={close}
              items={[
                { key: 'edit', icon: <Pencil className="h-4 w-4" />, label: 'Edit user information', onSelect: () => setEditing(true) },
                deactivated
                  ? { key: 'reactivate', icon: <UserCheck className="h-4 w-4" />, label: 'Reactivate user', onSelect: () => setConfirm(true) }
                  : { key: 'deactivate', icon: <UserX className="h-4 w-4" />, label: 'Deactivate user', danger: true, onSelect: () => setConfirm(true) },
              ]}
            />
          )}
        </Popover>
      </div>

      <div className="mt-5 flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="rounded-xl border border-line bg-white px-2 pt-2">
            <UnderlineTabs value={tab} onChange={(v) => setParams({ tab: v })} options={TABS} />
          </div>

          {tab === 'overview' && (
            <>
              <SectionCard id="personal-information" title="Personal information">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-2 lg:grid-cols-3">
                  <Row label="Name">{user.name}</Row>
                  <Row label="ID number">{user.idNumber ? <Masked value={user.idNumber} label="ID number" /> : '-'}</Row>
                  <Row label="Source of information">{user.sourceLabel === 'Wathq' ? 'Wathq' : 'Added by admin'}</Row>
                  <Row label="Date of birth">{user.dateOfBirth}</Row>
                  <Row label="Nationality">{user.nationality}</Row>
                  <Row label="Designation">{user.designation}</Row>
                  <Row label="Phone number">{user.phone ? <Masked value={user.phone} label="phone number" /> : '-'}</Row>
                </dl>
              </SectionCard>
              <SectionCard id="relationship" title="Relationship with entity">
                <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-2 lg:grid-cols-3">
                  <Row label="Entity name">{entity.nameAr}</Row>
                  <Row label="Unified number">{entity.unified}</Row>
                  <Row label="Ownership">{user.ownership !== undefined ? `${user.ownership} %` : '-'}</Row>
                  <Row label="Delegated user">No</Row>
                </dl>
              </SectionCard>
            </>
          )}

          {tab === 'delegation' && (
            <>
              <SectionCard id="delegation-record" title="Delegation record">
                <EmptyState title="No delegation registered" body="Registering an external delegation is not simulated in CLM Academy yet. Delegation requests from the borrower are handled as Delegation Request cases." />
              </SectionCard>
              <SectionCard
                id="user-permissions"
                title="Permissions"
                subtitle={`${granted.length} of ${ALL_SYSTEM_PERMISSIONS.length} system permissions for this entity`}
                actions={
                  <Button size="sm" onClick={() => setPerms(granted)} data-tour="manage-permissions">
                    Manage permissions
                  </Button>
                }
              >
                <PermissionTree value={granted} disabled />
              </SectionCard>
            </>
          )}

          {tab === 'associated' && (
            <SectionCard id="associated-accounts" title="Associated accounts">
              <table className="w-full overflow-hidden rounded-lg border border-line text-sm">
                <thead className="bg-surface-sunken text-left text-xs">
                  <tr>
                    {['Profile name', 'Account type', 'Designation', 'Ownership %', 'Status'].map((h) => (
                      <th key={h} className="h-9 px-3 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-line">
                    <td className="h-10 px-3">
                      <Link to={`/entities/${entity.id}`} className="link bidi">
                        {entity.nameAr}
                      </Link>
                    </td>
                    <td className="px-3">Borrower</td>
                    <td className="px-3">{user.designation}</td>
                    <td className="px-3">{user.ownership !== undefined ? `${user.ownership} %` : '-'}</td>
                    <td className="px-3">
                      <Badge tone={STATUS_TONE[user.status]}>{user.status}</Badge>
                    </td>
                  </tr>
                </tbody>
              </table>
            </SectionCard>
          )}

          {tab === 'history' && (
            <SectionCard id="history-log" title="History log">
              {(user.history ?? []).length === 0 ? (
                <EmptyState title="No changes yet" body="Edits, permission changes and status changes made to this user appear here." />
              ) : (
                <table className="w-full overflow-hidden rounded-lg border border-line text-sm" data-tour="user-history">
                  <thead className="bg-surface-sunken text-left text-xs">
                    <tr>
                      {['Action', 'Previous value', 'Updated value', 'Performer', 'Date'].map((h) => (
                        <th key={h} className="h-9 px-3 font-medium">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {user.history!.map((h) => (
                      <tr key={h.id} className="border-t border-line">
                        <td className="h-10 px-3">{h.action}</td>
                        <td className="bidi px-3 text-ink-muted">{h.previous}</td>
                        <td className="bidi px-3">{h.updated}</td>
                        <td className="px-3">{users.find((u) => u.id === h.byId)?.name ?? '-'}</td>
                        <td className="px-3">{fmtDateTime(h.at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </SectionCard>
          )}
        </div>

        <aside className="w-[300px] shrink-0 space-y-3">
          <RailCard id="user-account" title="Account">
            <RailRow label="Account status">
              <Badge tone={STATUS_TONE[user.status]}>{user.status}</Badge>
            </RailRow>
          </RailCard>
          <RailCard id="user-verification" title="Verification">
            <RailRow label="Identity (Yakeen)">{user.yakeenVerified ? 'Verified' : '—'}</RailRow>
            <RailRow label="Phone ownership">
              {user.phoneVerified ? (
                <Badge tone="green">Verified</Badge>
              ) : (
                <Button size="sm" disabled={!user.phone} onClick={() => update(entity.id, user.id, { phoneVerified: true }, 'Verify mobile number ownership')}>
                  Verify
                </Button>
              )}
            </RailRow>
            <RailRow label="KYC status">
              <Badge tone={user.yakeenVerified && user.dateOfBirth && user.phone && user.nationality ? 'green' : 'gray'}>{user.yakeenVerified && user.dateOfBirth && user.phone && user.nationality ? 'Verified' : 'Not verified'}</Badge>
            </RailRow>
          </RailCard>
          <RailCard id="user-aml" title="AML screening">
            <RailRow label="Sanctions">
              {user.sanction === 'Clear' ? (
                <Badge tone="green">Clear</Badge>
              ) : (
                <Button size="sm" onClick={() => update(entity.id, user.id, { sanction: 'Clear' }, 'Check sanction list')}>
                  Check
                </Button>
              )}
            </RailRow>
          </RailCard>
        </aside>
      </div>

      {editing && <EditUserDialog entityId={entity.id} user={user} onClose={() => setEditing(false)} />}
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        tour="user-status-dialog"
        title={deactivated ? 'Reactivate user?' : 'Deactivate user?'}
        description={deactivated ? 'The user regains access to this entity with their previous permissions.' : "The user loses access to this entity. Their record is kept, and other entities they belong to aren't affected."}
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Cancel</Button>
            <Button
              variant={deactivated ? 'primary' : 'danger'}
              onClick={() => {
                update(entity.id, user.id, { accountStatus: deactivated ? 'Registered' : 'Deactivated' }, deactivated ? 'Reactivate user' : 'Deactivate user');
                setConfirm(false);
              }}
            >
              {deactivated ? 'Reactivate user' : 'Deactivate user'}
            </Button>
          </>
        }
      />
      <Dialog
        open={perms !== null}
        onClose={() => setPerms(null)}
        width="xl"
        tour="manage-permissions-dialog"
        title="Manage permissions"
        description="Permissions apply to this entity only."
        footer={
          <>
            <Button onClick={() => setPerms(null)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                update(entity.id, user.id, { permissions: perms ?? [] }, 'Manage permissions');
                setPerms(null);
              }}
            >
              Save permissions
            </Button>
          </>
        }
      >
        {perms && <PermissionTree value={perms} onChange={setPerms} />}
      </Dialog>
    </div>
  );
}
