// Entity Profile → Users (BRD UC003 / UC004). Layout follows the Sandbox: Users / Invited users, Add user drawer,
// row actions: Edit user information, Check sanction list, See sanction response, Verify mobile number ownership.

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { MoreHorizontal, Pencil, Search, ShieldCheck, Smartphone, UserPlus, Eye } from 'lucide-react';
import type { CaseRecord, Entity } from '@/domain/types';
import { useClm, useUsers } from '@/store/caseStore';
import { Popover, MenuList } from '@/clm/components/ui/Popover';
import { Badge } from '@/clm/components/ui/Badge';
import { Button } from '@/clm/components/ui/Button';
import { Dialog, Drawer } from '@/clm/components/ui/Dialog';
import { Select } from '@/clm/components/ui/Select';
import { EmptyState, FormField } from '@/clm/components/ui/misc';
import { fmtDateTime } from '@/clm/format';
import { PermissionTree } from '../case-workspace/lifecycle/AuthorizationSections';
import { Masked } from '../case-workspace/lifecycle/shared';
import { entityUsers, STATUS_TONE, type EntityUser } from './users';

const TH = 'h-10 px-3 text-left text-xs font-medium text-ink-soft whitespace-nowrap';
const TD = 'h-12 px-3 text-sm whitespace-nowrap';
const input = (invalid?: boolean) => clsx('h-9 w-full rounded-md border px-3 text-sm outline-none', invalid ? 'border-red-500' : 'border-line');

export function EditUserDialog({ entityId, user, onClose }: { entityId: string; user: EntityUser; onClose: () => void }) {
  const update = useClm((s) => s.updateEntityUser);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [designation, setDesignation] = useState<string>(user.designation === 'User' ? 'User' : user.role === 'Owner' ? 'Owner' : 'Executive');
  const [touched, setTouched] = useState(false);
  const errs = { name: touched && !name.trim(), phone: touched && !/^05\d{8}$/.test(phone.replace(/\s/g, '')) };
  return (
    <Dialog
      open
      onClose={onClose}
      showClose
      tour="edit-user-dialog"
      title="Edit user information"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            data-tour="edit-user-save"
            onClick={() => {
              setTouched(true);
              if (!name.trim() || !/^05\d{8}$/.test(phone.replace(/\s/g, ''))) return;
              const ar = /[؀-ۿ]/.test(name);
              update(entityId, user.id, { nameAr: ar ? name.trim() : undefined, nameEn: ar ? undefined : name.trim(), phone: phone.replace(/\s/g, ''), role: designation === 'Owner' ? 'Owner' : designation === 'Executive' ? 'Executive' : 'Representative' }, 'Edit user information');
              onClose();
            }}
          >
            Save changes
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <FormField label="User name" required error={errs.name ? 'User name is required.' : undefined} htmlFor="eu-name">
          <input id="eu-name" dir="auto" className={input(errs.name)} value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
        <FormField label="Date of birth (Hijri)">
          <input disabled className={clsx(input(), 'bg-surface-sunken text-ink-muted')} value={user.dateOfBirth ?? '-'} title="Retrieved from a verified source — not editable" />
        </FormField>
        <FormField label="Phone number" required error={errs.phone ? 'Enter a Saudi mobile number such as 05XXXXXXXX.' : undefined} htmlFor="eu-phone">
          <input id="eu-phone" inputMode="tel" className={input(errs.phone)} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05XXXXXXXX" />
        </FormField>
        <FormField label="Designation">
          <Select value={designation} onChange={setDesignation} options={['User', 'Owner', 'Executive'].map((x) => ({ value: x, label: x }))} />
        </FormField>
      </div>
    </Dialog>
  );
}

function AddUserDrawer({ entity, onClose }: { entity: Entity; onClose: () => void }) {
  const add = useClm((s) => s.addEntityUser);
  const [type, setType] = useState('Executive');
  const [nid, setNid] = useState('');
  const [dob, setDob] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [invite, setInvite] = useState(true);
  const [simah, setSimah] = useState(false);
  const [perms, setPerms] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);
  const errs = {
    nid: !/^[12]\d{9}$/.test(nid) ? 'Enter a 10-digit National ID or Iqama starting with 1 or 2.' : undefined,
    dob: !dob ? 'Date of birth is required.' : undefined,
    name: !name.trim() ? 'Name is required.' : undefined,
    phone: !/^5\d{8}$/.test(phone.replace(/\s/g, '')) ? 'Enter the mobile number as 5XXXXXXXX.' : undefined,
  };
  const show = (k: keyof typeof errs) => (touched ? errs[k] : undefined);
  return (
    <Drawer open onClose={onClose} title="Add user">
      <div className="space-y-5" data-tour="add-user-drawer">
        <section className="space-y-3">
          <h3 className="text-sm font-semibold">User details</h3>
          <FormField label="User type" required>
            <Select value={type} onChange={setType} options={['User', 'Executive', 'Owner'].map((x) => ({ value: x, label: x }))} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="National ID / Iqama" required error={show('nid')} htmlFor="au-nid">
              <input id="au-nid" className={input(!!show('nid'))} value={nid} onChange={(e) => setNid(e.target.value.trim())} placeholder="Enter National ID / Iqama" />
            </FormField>
            <FormField label="Date of Birth" required error={show('dob')} htmlFor="au-dob">
              <input id="au-dob" type="date" className={input(!!show('dob'))} value={dob} onChange={(e) => setDob(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Name" required error={show('name')} htmlFor="au-name">
            <input id="au-name" dir="auto" className={input(!!show('name'))} value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter Name" />
          </FormField>
          <FormField label="Phone Number" required error={show('phone')} htmlFor="au-phone">
            <div className={clsx('flex h-9 items-center rounded-md border px-3 text-sm', show('phone') ? 'border-red-500' : 'border-line')}>
              <span className="mr-2 text-ink-muted">+966</span>
              <input id="au-phone" className="w-full outline-none" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="5X XXX XXXX" />
            </div>
          </FormField>
        </section>
        <section className="space-y-2 border-t border-line pt-4">
          <h3 className="text-sm font-semibold">Send to user</h3>
          <label className="flex items-center justify-between text-sm">
            Send invitation <input type="checkbox" checked={invite} onChange={(e) => setInvite(e.target.checked)} className="h-4 w-4 accent-ink" />
          </label>
          <label className="flex items-center justify-between text-sm">
            Send SIMAH consent <input type="checkbox" checked={simah} onChange={(e) => setSimah(e.target.checked)} className="h-4 w-4 accent-ink" />
          </label>
        </section>
        <section className="space-y-3 border-t border-line pt-4">
          <h3 className="text-sm font-semibold">Permissions</h3>
          <PermissionTree value={perms} onChange={setPerms} />
        </section>
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            data-tour="add-user-submit"
            onClick={() => {
              setTouched(true);
              if (Object.values(errs).some(Boolean)) return;
              add(entity.id, { type, nid, dob, name: name.trim(), phone: `05${phone.replace(/\s/g, '').slice(1)}`, sendInvitation: invite, permissions: perms });
              onClose();
            }}
          >
            Add user
          </Button>
        </div>
      </div>
    </Drawer>
  );
}

function SanctionDialog({ user, onClose }: { user: EntityUser; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} showClose title="Sanction response" description="Simulated AML / sanctions screening response." footer={<Button onClick={onClose}>Close</Button>}>
      <p className="text-sm">
        {user.sanction === 'Clear' ? (
          <>
            Result: <Badge tone="green">Clear</Badge> — no match on the sanctions lists.
          </>
        ) : (
          'No screening has been run for this user yet. Use Check sanction list first.'
        )}
      </p>
    </Dialog>
  );
}

export function EntityUsersTab({ entity, dd }: { entity: Entity; dd?: CaseRecord }) {
  const users = useUsers();
  const update = useClm((s) => s.updateEntityUser);
  const resend = useClm((s) => s.resendInvitation);
  const [sub, setSub] = useState<'users' | 'invited'>('users');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<EntityUser | null>(null);
  const [sanction, setSanction] = useState<EntityUser | null>(null);
  const list = useMemo(() => entityUsers(entity, dd), [entity, dd]);
  const shown = list.filter((u) => !q.trim() || u.name.toLowerCase().includes(q.trim().toLowerCase()) || (u.idNumber ?? '').includes(q.trim()));
  const invited = entity.invitedUsers ?? [];

  return (
    <section className="rounded-xl border border-line bg-white p-3" data-tour="entity-users">
      <div className="flex items-center justify-between">
        <div className="flex gap-4 border-b border-line">
          {(['users', 'invited'] as const).map((k) => (
            <button key={k} type="button" onClick={() => setSub(k)} className={clsx('-mb-px border-b-2 px-1 pb-2 text-sm', sub === k ? 'border-ink font-medium' : 'border-transparent text-ink-muted')}>
              {k === 'users' ? 'Users' : 'Invited users'}
            </button>
          ))}
        </div>
        <Button size="sm" variant="primary" onClick={() => setAdding(true)} data-tour="add-user">
          <UserPlus className="h-3.5 w-3.5" />
          Add user
        </Button>
      </div>

      {sub === 'users' ? (
        <>
          <label className="mt-3 flex h-9 w-80 items-center gap-2 rounded-md border border-line px-3">
            <Search className="h-4 w-4 text-ink-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or ID number" className="w-full text-sm outline-none" />
          </label>
          <div className="mt-3 overflow-x-auto rounded-lg border border-line">
            <table className="w-full border-collapse">
              <thead className="bg-surface-sunken">
                <tr>
                  {['User name', 'Designation', 'ID number', 'Account status', 'Nationality', 'Phone number', 'Date of birth', 'Source', 'Actions'].map((h) => (
                    <th key={h} className={TH}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((u) => (
                  <tr key={u.id} className="border-t border-line" data-user-row={u.id}>
                    <td className={TD}>
                      <Link to={`/entities/${entity.id}/users/${u.id}`} className="link bidi">
                        {u.name}
                      </Link>
                    </td>
                    <td className={TD}>{u.designation}</td>
                    <td className={TD}>{u.idNumber ? <Masked value={u.idNumber} label="ID number" /> : '-'}</td>
                    <td className={TD}>
                      <Badge tone={STATUS_TONE[u.status]}>{u.status}</Badge>
                    </td>
                    <td className={TD}>{u.nationality ?? '-'}</td>
                    <td className={TD}>{u.phone ? <Masked value={u.phone} label="phone number" /> : '-'}</td>
                    <td className={TD}>{u.dateOfBirth ?? '-'}</td>
                    <td className={TD}>{u.sourceLabel}</td>
                    <td className={TD}>
                      <Popover
                        align="end"
                        trigger={({ toggle, ref }) => (
                          <button ref={ref} type="button" onClick={toggle} aria-label="User actions" className="rounded p-1 hover:bg-surface-sunken" data-tour="user-actions">
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        )}
                      >
                        {(close) => (
                          <MenuList
                            close={close}
                            items={[
                              { key: 'edit', icon: <Pencil className="h-4 w-4" />, label: 'Edit user information', onSelect: () => setEditing(u) },
                              { key: 'check', icon: <ShieldCheck className="h-4 w-4" />, label: 'Check sanction list', onSelect: () => update(entity.id, u.id, { sanction: 'Clear' }, 'Check sanction list') },
                              { key: 'see', icon: <Eye className="h-4 w-4" />, label: 'See sanction response', onSelect: () => setSanction(u) },
                              { key: 'verify', icon: <Smartphone className="h-4 w-4" />, label: 'Verify mobile number ownership', disabled: !u.phone, hint: 'No phone number', onSelect: () => update(entity.id, u.id, { phoneVerified: true }, 'Verify mobile number ownership') },
                            ]}
                          />
                        )}
                      </Popover>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shown.length === 0 && <EmptyState title="No users" body={dd ? 'No user matches your search.' : 'Users appear once ownership is retrieved from Wathq (Due Diligence case) or added here.'} />}
          </div>
        </>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full border-collapse">
            <thead className="bg-surface-sunken">
              <tr>
                {['User name', 'ID number', 'Phone number', 'Date of birth', 'Added by', 'Invited at', 'Status', ''].map((h) => (
                  <th key={h} className={TH}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {invited.map((i) => (
                <tr key={i.id} className="border-t border-line">
                  <td className={TD}>
                    <span className="bidi">{i.name}</span>
                  </td>
                  <td className={TD}>
                    <Masked value={i.nid} label="ID number" />
                  </td>
                  <td className={TD}>
                    <Masked value={i.phone} label="phone number" />
                  </td>
                  <td className={TD}>{i.dob}</td>
                  <td className={TD}>{users.find((x) => x.id === i.addedById)?.name ?? '-'}</td>
                  <td className={TD}>{fmtDateTime(i.invitedAt)}</td>
                  <td className={TD}>
                    <Badge tone={i.status === 'Pending' ? 'orange' : 'gray'}>{i.status}</Badge>
                  </td>
                  <td className={TD}>
                    <Button size="sm" onClick={() => resend(entity.id, i.id)}>
                      Resend
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {invited.length === 0 && <EmptyState title="No invited users" />}
        </div>
      )}
      {adding && <AddUserDrawer entity={entity} onClose={() => setAdding(false)} />}
      {editing && <EditUserDialog entityId={entity.id} user={editing} onClose={() => setEditing(null)} />}
      {sanction && <SanctionDialog user={list.find((x) => x.id === sanction.id) ?? sanction} onClose={() => setSanction(null)} />}
    </section>
  );
}
