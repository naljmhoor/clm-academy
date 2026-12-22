import { beforeEach, describe, expect, it } from 'vitest';
import { ddCaseFor, useClm } from '@/store/caseStore';
import { evaluateRequirements } from './eddRules';
import { entityUsers } from '@/clm/features/entity-profile/users';
import { entityEvents, entityWarnings } from '@/clm/features/entity-profile/EntityRail';
import { answerQuestion } from '@/training/assistant/engine';

const st = () => useClm.getState();
const entity = (id: string) => st().entities.find((e) => e.id === id)!;

beforeEach(() => st().resetAll());

describe('Create case manually (DF-4962)', () => {
  it('creates one Open Due Diligence case linked to the entity and logs it', () => {
    expect(ddCaseFor(st().cases, '33001')).toBeUndefined();
    const id = st().createCaseManually('33001')!;
    const c = st().cases.find((x) => x.id === id)!;
    expect(c).toMatchObject({ type: 'edd', status: 'open', entityId: '33001', createdById: 'u-trainee', jobsTriggered: false });
    expect(c.assigneeId).toBeUndefined();
    expect(c.activity[0].action).toBe('created the case manually');
    expect(entity('33001').onboarding).toEqual({ done: 1, total: 4 }); // onboarding untouched
    expect(evaluateRequirements(c).length).toBeGreaterThan(0); // normal DD rules apply
  });
  it('never creates a second DD case, even when the existing one is closed', () => {
    const closed = st().cases.find((c) => c.id === 'CS-1839')!;
    expect(closed.status).toBe('closed');
    const before = st().cases.length;
    expect(st().createCaseManually(closed.entityId)).toBeUndefined();
    const id = st().createCaseManually('33003')!;
    expect(st().createCaseManually('33003')).toBeUndefined();
    expect(st().cases.length).toBe(before + 1);
    expect(id).toMatch(/^CS-\d+$/);
  });
  it('resetEntities removes training-created cases', () => {
    st().createCaseManually('33005');
    st().resetEntities(['33005']);
    expect(ddCaseFor(st().cases, '33005')).toBeUndefined();
  });
});

describe('Entity Profile', () => {
  it('flags, blocks and records significant events', () => {
    st().flagEntity('32102', 'Conflict Of Interest', 'Shared director');
    st().setEntityBlocked('32102', true);
    const e = entity('32102');
    expect(e.flags?.[0]).toMatchObject({ type: 'Conflict Of Interest', reason: 'Shared director' });
    expect(e.blocked).toBe(true);
    const cases = st().cases.filter((c) => c.entityId === '32102');
    expect(entityWarnings(e, cases).map((w) => w.text)).toEqual(expect.arrayContaining([expect.stringMatching(/blocked/), expect.stringMatching(/AML/)]));
    expect(entityEvents(e, cases)[0].title).toBe('Company blocked');
  });
  it('edits a user on the DD case, so the case sees the same change', () => {
    const dd = ddCaseFor(st().cases, '32102')!;
    const u = entityUsers(entity('32102'), dd)[0];
    st().updateEntityUser('32102', u.id, { phone: '0512345678' }, 'Edit user information');
    const after = ddCaseFor(st().cases, '32102')!.edd.stakeholders.find((s) => s.id === u.id)!;
    expect(after.phone).toBe('0512345678');
    expect(after.history?.[0].action).toBe('Edit user information');
  });
  it('adds invited and directly-added users', () => {
    st().addEntityUser('33001', { type: 'Executive', nid: '1012345678', dob: '1990-01-01', name: 'Test User', phone: '0511111111', sendInvitation: true, permissions: [] });
    st().addEntityUser('33001', { type: 'Owner', nid: '1012345679', dob: '1990-01-02', name: 'Second User', phone: '0522222222', sendInvitation: false, permissions: ['view_wallet'] });
    expect(entity('33001').invitedUsers?.[0].status).toBe('Pending');
    expect(entityUsers(entity('33001')).map((u) => [u.name, u.status, u.sourceLabel])).toEqual([['Second User', 'Unregistered', 'Admin']]);
  });
});

describe('Ask CLM knows the new features', () => {
  it('answers about manual case creation and the Entity Profile', () => {
    expect(answerQuestion('How do I create a case manually?', { module: 'case-queue' }).citations[0].articleId).toBe('create-case');
    expect(answerQuestion('What is in the entity profile?', { module: 'entities' }).citations[0].articleId).toBe('entity-profile');
    expect(answerQuestion('كيف أضع علامة على المنشأة flag entity', { module: 'entities' }).citations[0].articleId).toBe('entity-actions');
  });
});

describe('Register external delegation (UC008)', () => {
  it('records the delegation, links an existing document, grants permissions and logs history', () => {
    const dd = ddCaseFor(st().cases, '32102')!;
    const [delegated, delegator] = entityUsers(entity('32102'), dd);
    const doc = dd.documents[0];
    st().registerExternalDelegation('32102', delegated.id, { delegatorIds: [delegator.id], startDate: '2026-01-01', endDate: '2099-01-01', primary: ['facility_contract'], system: ['view_wallet'], existingDocId: doc.id });
    const after = ddCaseFor(st().cases, '32102')!;
    const u = after.edd.stakeholders.find((s) => s.id === delegated.id)!;
    expect(u.delegations?.[0]).toMatchObject({ source: 'External delegation', delegatorIds: [delegator.id], document: doc.file });
    expect(u.permissions).toContain('view_wallet');
    expect(u.history?.[0].action).toBe('Register external delegation');
    expect(after.documents.length).toBe(dd.documents.length); // existing document linked, not duplicated
    expect(entity('32102').events?.[0].title).toMatch(/^Delegation Granted to/);
  });
  it('saves a newly uploaded document as a Delegation Document', () => {
    const dd = ddCaseFor(st().cases, '32102')!;
    const [delegated, delegator] = entityUsers(entity('32102'), dd);
    const file = { id: 'f-new', name: 'Delegation_Letter.pdf', sizeKb: 120, uploadedAt: new Date().toISOString(), mime: 'application/pdf' };
    st().registerExternalDelegation('32102', delegated.id, { delegatorIds: [delegator.id], startDate: '2026-01-01', primary: [], system: ['view_users'], newFile: file });
    expect(ddCaseFor(st().cases, '32102')!.documents[0]).toMatchObject({ type: 'Delegation Document', name: 'Delegation_Letter.pdf' });
  });
});
