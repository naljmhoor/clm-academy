// Entity users = stakeholders retrieved from Wathq on the entity's Due Diligence case + users added from the profile.
// Keeping them on the DD case means a change in the profile is the same record the case shows (BRD UC001 sync rule).

import type { CaseRecord, Entity, Stakeholder } from '@/domain/types';

export type AccountStatus = NonNullable<Stakeholder['accountStatus']>;

export interface EntityUser extends Stakeholder {
  name: string;
  designation: string;
  status: AccountStatus;
  sourceLabel: 'Wathq' | 'Admin';
  onCase: boolean;
}

const DESIGNATION: Record<Stakeholder['role'], string> = {
  Owner: 'Owner',
  Executive: 'Executive',
  'Company Director': 'Company Director',
  Representative: 'User',
};

export function entityUsers(entity: Entity, dd?: CaseRecord): EntityUser[] {
  const fromCase = (dd?.edd.stakeholders ?? []).map((s, i) => ({ s, onCase: true, i }));
  const added = (entity.addedUsers ?? []).map((s, i) => ({ s, onCase: false, i: i + 100 }));
  return [...fromCase, ...added].map(({ s, onCase, i }) => ({
    ...s,
    name: s.nameAr ?? s.nameEn ?? '-',
    designation: DESIGNATION[s.role],
    status: s.accountStatus ?? (i === 0 ? 'Registered' : 'Unregistered'),
    sourceLabel: s.source ?? 'Wathq',
    onCase,
  }));
}

export const STATUS_TONE: Record<AccountStatus, 'green' | 'gray' | 'red'> = { Registered: 'green', Unregistered: 'gray', Deactivated: 'red' };
