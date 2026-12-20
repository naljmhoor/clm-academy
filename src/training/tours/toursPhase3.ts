// Phase III walkthroughs: Create case manually (DF-4962) and the Entity Profile (CLM BRD Phase III).
// Wording lives in ./content/phase3.en.ts and ./content/phase3.ar.ts.

import { ddCaseFor, useClm } from '@/store/caseStore';
import type { Tour, TourCtx } from './types';

const NEW_ENTITY = '33003'; // Suhool Foods — registered, no case yet
const PROFILE_CASE = 'CS-1845';
const PROFILE_ENTITY = '32102'; // entity of CS-1845
const profile = (tab?: string) => `/entities/${PROFILE_ENTITY}${tab ? `?tab=${tab}` : ''}`;
const onProfile = (ctx: TourCtx) => ctx.path.startsWith(`/entities/${PROFILE_ENTITY}`);
const newCase = () => ddCaseFor(useClm.getState().cases, NEW_ENTITY);

export const PHASE3_TOURS: Tour[] = [
  {
    id: 'create-case',
    minutes: 5,
    level: 'Beginner',
    caseIds: [],
    entityIds: [NEW_ENTITY],
    steps: [
      { id: 'button', target: 'create-case', route: '/cases', done: (ctx) => ctx.dom('create-case-dialog') || !!newCase() },
      { id: 'entity', target: 'create-case-entity', expectRoute: /^\/cases/, done: (ctx) => ctx.dom('create-case-entity-card') || !!newCase() },
      { id: 'check', target: 'create-case-dialog', expectRoute: /^\/cases/ },
      { id: 'submit', target: 'create-case-submit', expectRoute: /^\/cases/, done: () => !!newCase() },
      { id: 'workspace', target: 'workspace-header', expectRoute: /^\/cases\/CS-/ },
      { id: 'activity', target: 'activity-log-tab', expectRoute: /^\/cases\/CS-/, done: (ctx) => ctx.dom('activity-log-panel') },
      { id: 'entity-link', target: 'case-entity-link', expectRoute: /^\/cases\/CS-/ },
    ],
  },
  {
    id: 'entity-profile',
    minutes: 6,
    level: 'Beginner',
    caseIds: [PROFILE_CASE],
    entityIds: [PROFILE_ENTITY],
    steps: [
      { id: 'registry', target: 'entities-search', route: '/entities' },
      { id: 'open', target: `entity-link-${PROFILE_ENTITY}`, route: '/entities', done: (ctx) => onProfile(ctx) },
      { id: 'header', target: 'entity-header', route: profile() },
      { id: 'tabs', target: 'entity-tabs', route: profile() },
      { id: 'overview', target: 'kyb', route: profile('overview') },
      { id: 'rail', target: 'entity-rail', route: profile('overview') },
      { id: 'ownership', target: 'owners', route: profile('ownership_management') },
      { id: 'users', target: 'entity-users', route: profile('users') },
      { id: 'cases', target: 'entity-cases', route: profile('cases') },
      { id: 'documents', target: 'entity-documents', route: profile('documents') },
    ],
  },
  {
    id: 'manage-entity',
    minutes: 7,
    level: 'Intermediate',
    caseIds: [PROFILE_CASE],
    entityIds: [PROFILE_ENTITY],
    steps: [
      { id: 'menu', target: 'entity-actions', route: profile('overview'), done: (ctx) => ctx.dom('flag-entity-dialog') || (ctx.entityOf(PROFILE_CASE)?.flags?.length ?? 0) > 0 },
      { id: 'flag', target: 'flag-entity-dialog', expectRoute: /^\/entities\//, done: (ctx) => (ctx.entityOf(PROFILE_CASE)?.flags?.length ?? 0) > 0 },
      { id: 'flagged', target: 'entity-flags', route: profile('overview') },
      {
        id: 'user',
        target: 'user-actions',
        route: profile('users'),
        done: (ctx) => ctx.dom('edit-user-dialog') || !!ctx.caseOf(PROFILE_CASE)?.edd.stakeholders.some((s) => s.history?.some((h) => h.action === 'Edit user information')),
      },
      {
        id: 'edit',
        target: 'edit-user-dialog',
        expectRoute: /^\/entities\//,
        done: (ctx) => !!ctx.caseOf(PROFILE_CASE)?.edd.stakeholders.some((s) => s.history?.some((h) => h.action === 'Edit user information')),
      },
      { id: 'signing', target: 'signing-edit', route: profile('signing_authority'), done: (ctx) => ctx.dom('signing-save') },
      { id: 'synced', target: 'signing', route: profile('signing_authority') },
    ],
  },
  {
    id: 'entity-case-link',
    minutes: 4,
    level: 'Beginner',
    caseIds: [PROFILE_CASE],
    entityIds: [PROFILE_ENTITY],
    steps: [
      { id: 'from-case', target: 'case-entity-link', route: `/cases/${PROFILE_CASE}`, done: (ctx) => onProfile(ctx) },
      { id: 'cases-tab', target: 'entity-tab-cases', expectRoute: /^\/entities\//, done: (ctx) => onProfile(ctx) && ctx.path.includes('tab=cases') },
      { id: 'same-records', target: 'entity-cases', expectRoute: /^\/entities\// },
      { id: 'back', target: `entity-case-${PROFILE_CASE}`, expectRoute: /^\/entities\//, done: (ctx) => ctx.path.startsWith(`/cases/${PROFILE_CASE}`) },
      { id: 'sync', target: 'case-rail', route: `/cases/${PROFILE_CASE}` },
    ],
  },
];
