// CLM Phase III Entity Profile (BRD "Borrower Entity Profile" UC001–UC007), structured like the Sandbox:
// header + "⋯" actions, tabs Overview · Ownership & Management · Signing Authority · Users · Bank Information · Cases · Documents,
// right rail Entity Flags · Entity Warnings · Entity Consent · Recent activity (hidden on Users, as in the Sandbox).
//
// Sections that also exist on the Due Diligence case reuse the case components with the entity's DD case as context,
// so a change made here is the same change the case shows, and vice versa.

import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Building2, CircleAlert } from 'lucide-react';
import { ddCaseFor, useClm, useEntity } from '@/store/caseStore';
import { useBreadcrumbs } from '@/clm/components/layout/crumbs';
import { Field, FieldGrid, SectionCard } from '@/clm/components/ui/Card';
import { Badge } from '@/clm/components/ui/Badge';
import { EmptyState, UnderlineTabs } from '@/clm/components/ui/misc';
import { CLIENT_TYPE_LABEL } from '../case-shared/ClientLink';
import { WorkspaceContext } from '../case-workspace/context';
import { KybSection, KycSection } from '../case-workspace/sections/EntitySections';
import { AddressSection, AmlSection, WorkforceSection, ZatcaSection } from '../case-workspace/sections/VerificationSections';
import { LicenseTab } from '../case-workspace/tabs/LicenseTab';
import { HierarchySection, OwnersSection, SigningSection } from '../case-workspace/tabs/OwnershipTab';
import { EntityActionsMenu } from './EntityActions';
import { EntityConsentCard, EntityFlagsCard, EntityWarningsCard, RecentActivityCard } from './EntityRail';
import { EntityUsersTab } from './EntityUsersTab';
import { EntityBankTab, EntityCasesTab, EntityDocumentsTab } from './EntityTabs';
import { WathqSnapshotsSection, ChangeHistorySection } from './OwnershipExtras';

export type EntityTab = 'overview' | 'ownership_management' | 'signing_authority' | 'users' | 'bank_information' | 'cases' | 'documents';
const TABS: { value: EntityTab; label: string }[] = [
  { value: 'overview', label: 'Overview' },
  { value: 'ownership_management', label: 'Ownership & Management' },
  { value: 'signing_authority', label: 'Signing Authority' },
  { value: 'users', label: 'Users' },
  { value: 'bank_information', label: 'Bank Information' },
  { value: 'cases', label: 'Cases' },
  { value: 'documents', label: 'Documents' },
];

function NoDueDiligence({ what }: { what: string }) {
  return (
    <section className="rounded-xl border border-line bg-white p-3">
      <EmptyState icon={<Building2 className="h-5 w-5" />} title={`${what} not available yet`} body="This information is retrieved during Due Diligence. Create a Due Diligence case for this entity from the Case Queue (Create case) and start work on it." />
    </section>
  );
}

export function EntityProfilePage() {
  const { entityId } = useParams();
  const entity = useEntity(entityId);
  const allCases = useClm((s) => s.cases);
  const cases = useMemo(() => allCases.filter((c) => c.entityId === entityId), [allCases, entityId]);
  const dd = entityId ? ddCaseFor(allCases, entityId) : undefined;
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('tab') as EntityTab | null;
  const tab: EntityTab = TABS.some((t) => t.value === tabParam) ? tabParam! : 'overview';
  useBreadcrumbs([{ label: 'Client Registry' }, { label: 'Entities', to: '/entities' }, { label: entity ? `${entity.nameAr} - ${entity.unified}` : (entityId ?? '') }]);

  if (!entity) return <EmptyState icon={<CircleAlert className="h-5 w-5" />} title="Entity not found" body={<Link to="/entities" className="link">Back to Entities</Link>} />;

  const withDd = (node: React.ReactNode, what: string) =>
    dd ? <WorkspaceContext.Provider value={{ c: dd, entity, readOnly: false }}>{node}</WorkspaceContext.Provider> : <NoDueDiligence what={what} />;

  return (
    <div className="px-6 py-6">
      <div className="flex items-start gap-3" data-tour="entity-header">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="bidi text-2xl font-semibold underline decoration-1 underline-offset-4">
              {entity.nameAr} - {entity.unified}
            </h1>
            <Badge tone="blue">{CLIENT_TYPE_LABEL[entity.clientType]}</Badge>
            <Badge tone="orange">{entity.registryStatus}</Badge>
            {entity.blocked && <Badge tone="red">Blocked</Badge>}
          </div>
          <p className="mt-1 flex gap-4 text-xs text-ink-muted">
            <span>
              Profile ID <span className="font-medium text-ink">{entity.profileId ?? '-'}</span>
            </span>
            <span>
              Entity ID <span className="font-medium text-ink">{entity.id}</span>
            </span>
          </p>
        </div>
        <EntityActionsMenu entity={entity} />
      </div>

      <div className="mt-5 flex items-start gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          <div className="rounded-xl border border-line bg-white px-2 pt-2" data-tour="entity-tabs">
            <UnderlineTabs value={tab} onChange={(v) => setParams({ tab: v })} options={TABS.map((t) => ({ ...t, tour: `entity-tab-${t.value}` }))} />
          </div>

          {tab === 'overview' &&
            (dd ? (
              withDd(
                <div className="space-y-3">
                  <KybSection />
                  <KycSection />
                  <AddressSection />
                  <ZatcaSection />
                  <LicenseTab />
                  <AmlSection />
                  <WorkforceSection />
                </div>,
                'Overview',
              )
            ) : (
              <div className="space-y-3">
                <SectionCard id="kyb" title="KYB Verification" subtitle="Registration details held for this entity. Wathq information is retrieved during Due Diligence.">
                  <FieldGrid>
                    <Field label="Entity name (Arabic)">{entity.nameAr}</Field>
                    <Field label="Entity name (English)">{entity.nameEn ?? '—'}</Field>
                    <Field label="CR Number">{entity.cr}</Field>
                    <Field label="Unified number">{entity.unified}</Field>
                  </FieldGrid>
                </SectionCard>
                <NoDueDiligence what="KYC, address, VAT & Zakat, licenses, AML and workforce information" />
              </div>
            ))}
          {tab === 'ownership_management' &&
            withDd(
              <div className="space-y-3">
                <OwnersSection />
                <HierarchySection />
                <WathqSnapshotsSection entity={entity} />
                <ChangeHistorySection cases={cases} />
              </div>,
              'Ownership & Management',
            )}
          {tab === 'signing_authority' && withDd(<SigningSection gated />, 'Signing Authority')}
          {tab === 'users' && <EntityUsersTab entity={entity} dd={dd} />}
          {tab === 'bank_information' && <EntityBankTab entity={entity} cases={cases} />}
          {tab === 'cases' && <EntityCasesTab cases={cases} />}
          {tab === 'documents' && <EntityDocumentsTab entity={entity} cases={cases} dd={dd} />}
        </div>

        {tab !== 'users' && (
          <aside className="sticky top-4 w-[300px] shrink-0 space-y-3" data-tour="entity-rail">
            <EntityFlagsCard entity={entity} />
            <EntityWarningsCard entity={entity} cases={cases} />
            <EntityConsentCard dd={dd} />
            <RecentActivityCard entity={entity} cases={cases} />
          </aside>
        )}
      </div>
    </div>
  );
}
