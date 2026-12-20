// Practice: Create case manually (DF-4962) and the Entity Profile (CLM BRD Phase III).

import { ddCaseFor, useClm } from '@/store/caseStore';
import type { TourCtx } from '../tours/types';
import type { PracticeScenario } from './scenarios';

const dd = (entityId: string) => ddCaseFor(useClm.getState().cases, entityId);
const onEntity = (c: TourCtx, id: string, tab?: string) => c.path.startsWith(`/entities/${id}`) && (!tab || c.path.includes(`tab=${tab}`));

export const PHASE3_SCENARIOS: PracticeScenario[] = [
  {
    id: 'create-dd-case',
    title: 'Open a Due Diligence case for a referred company',
    difficulty: 'Easy',
    caseId: '',
    entityIds: ['33005'],
    startRoute: '/cases',
    context: 'Sales referred Marsa Logistics Services (Client ID 33005). The borrower has not finished onboarding (3 of 4 tasks), but Operations wants to start Due Diligence now.',
    objective: 'Create the Due Diligence case yourself, then check it was recorded correctly.',
    tasks: [
      { id: 'dialog', label: 'Open the Create case form', hint: 'Case Queue → Create case (top right).', check: (c) => c.dom('create-case-dialog') || !!dd('33005') },
      { id: 'create', label: 'Create a Due Diligence case for Marsa Logistics Services', hint: 'Entity → search "Marsa" or 33005 → select → Create case.', check: () => !!dd('33005') },
      { id: 'audit', label: 'Find the creation in the new case’s Activity Log', hint: 'In the new case: Comments & activity → Activity Log.', check: (c) => !!dd('33005') && c.path.startsWith(`/cases/${dd('33005')!.id}`) && c.dom('activity-log-panel') },
    ],
    quiz: {
      question: 'The borrower has not finished onboarding. Can you still create the DD case?',
      options: ['No — onboarding must be complete', 'Yes — onboarding progress does not block manual creation', 'Only for SCF companies'],
      answer: 1,
      explanation: 'DF-4962: a DD case can be created regardless of onboarding progress, and creating it does not change the onboarding status.',
    },
    solution: ['Case Queue → Create case.', 'Entity → search 33005 → select Marsa Logistics Services. The green message confirms no DD case exists.', 'Create case → the new case opens.', 'Activity Log shows "created the case manually".'],
    relatedArticle: 'create-case',
  },
  {
    id: 'duplicate-dd-case',
    title: 'Handle a company that already has a DD case',
    difficulty: 'Easy',
    caseId: 'CS-1839',
    startRoute: '/cases',
    context: 'A colleague asks you to open a Due Diligence case for Sadan Trading Est. (Client ID 32108). You suspect one was done before.',
    objective: 'Check with Create case, then open the existing case instead of creating a new one.',
    tasks: [
      { id: 'check', label: 'See the duplicate message for Sadan Trading Est.', hint: 'Create case → Entity → search 32108 → select it.', check: (c) => c.dom('create-case-duplicate') },
      { id: 'open', label: 'Open the existing case from the message', hint: 'Click the Case ID card ("Open case").', check: (c) => c.path.startsWith('/cases/CS-1839') },
    ],
    quiz: {
      question: 'Sadan Trading’s DD case is Closed. Can another DD case be created?',
      options: ['Yes, because it is closed', 'No — one DD case per company, including closed ones', 'Only after 12 months'],
      answer: 1,
      explanation: 'A company must not have more than one DD case, whether Open, In Progress, Need Info or Closed.',
    },
    solution: ['Create case → search 32108 → select.', 'The red message shows CS-1839 (Closed · Approved).', 'Click it to open the existing case.'],
    relatedArticle: 'create-case',
  },
  {
    id: 'find-entity-registry',
    title: 'Find a company in Client Registry',
    difficulty: 'Easy',
    caseId: '',
    entityIds: ['33007'],
    startRoute: '/entities',
    context: 'The relationship manager mentions "Qimam Contracting" and asks whether it has any CLM case.',
    objective: 'Find the company, open its profile and check its cases.',
    tasks: [
      { id: 'search', label: 'Open the Entity Profile of Qimam Contracting Co.', hint: 'Client Registry → Entities → search "Qimam" → click the name.', check: (c) => onEntity(c, '33007') },
      { id: 'cases', label: 'Open its Cases tab', hint: 'Tabs at the top of the profile.', check: (c) => onEntity(c, '33007', 'cases') },
    ],
    quiz: {
      question: 'What does the Cases tab show for Qimam Contracting?',
      options: ['An open Due Diligence case', 'No cases yet', 'A closed IBAN Review case'],
      answer: 1,
      explanation: 'The company is registered but has no CLM case yet — you could create a DD case for it with Create case.',
    },
    solution: ['Entities → search Qimam → open the profile.', 'Cases tab → "This entity has no CLM cases yet."'],
    relatedArticle: 'entity-profile',
  },
  {
    id: 'entity-case-navigation',
    title: 'Move between a company and its cases',
    difficulty: 'Easy',
    caseId: 'CS-1845',
    entityIds: ['32102'],
    context: 'You are reviewing CS-1845 and want to see what else is going on with the company.',
    objective: 'Go from the case to the company, review its warnings and cases, and come back.',
    tasks: [
      { id: 'profile', label: 'Open the company’s Entity Profile from the case', hint: 'Entity Details → click the client name.', check: (c) => onEntity(c, '32102') },
      { id: 'cases', label: 'Open the company’s Cases tab', hint: 'Tabs at the top of the profile.', check: (c) => onEntity(c, '32102', 'cases') },
      { id: 'back', label: 'Return to CS-1845 from the Cases tab', hint: 'Click CS-1845 in the list.', check: (c) => c.path.startsWith('/cases/CS-1845') && c.dom('workspace-header') },
    ],
    quiz: {
      question: 'Why does Entity Warnings show an item for this company?',
      options: ['The company is blocked', 'An AML screening result is pending action on CS-1845', 'The ZATCA certificate expired'],
      answer: 1,
      explanation: 'Entity Warnings is derived from the company’s live cases. CS-1845 has an AML result pending review.',
    },
    solution: ['CS-1845 → Entity Details → client name.', 'Entity Warnings shows "AML screening result pending action" with a link to CS-1845.', 'Cases tab → CS-1845.'],
    relatedArticle: 'entity-profile',
  },
  {
    id: 'manage-entity-actions',
    title: 'Flag a company and update a user',
    difficulty: 'Medium',
    caseId: 'CS-1902',
    entityIds: ['32120'],
    startRoute: '/entities/32120',
    context: 'Compliance asks you to flag Client ID 32120 for Conflict Of Interest, and the company says one of its users has a new mobile number.',
    objective: 'Flag the entity with the right type and reason, update the user’s phone number and verify ownership of the new number.',
    tasks: [
      { id: 'flag', label: 'Flag the entity as Conflict Of Interest with a reason', hint: '⋯ → Flag entity → Flag Type + Reason → Close.', check: (c) => !!c.entityOf('CS-1902')?.flags?.some((f) => f.type === 'Conflict Of Interest' && !!f.reason) },
      { id: 'phone', label: 'Change a user’s phone number', hint: 'Users → ⋯ on the row → Edit user information → Phone number (05XXXXXXXX) → Save changes.', check: (c) => !!c.caseOf('CS-1902')?.edd.stakeholders.some((s) => s.history?.some((h) => h.action === 'Edit user information')) },
      { id: 'verify', label: 'Verify mobile number ownership for that user', hint: 'Users → ⋯ → Verify mobile number ownership.', check: (c) => !!c.caseOf('CS-1902')?.edd.stakeholders.some((s) => s.phoneVerified) },
    ],
    fail: (c) => (c.entityOf('CS-1902')?.blocked ? 'The entity was blocked. Compliance asked for a flag, which does not restrict access. Restart to try again.' : undefined),
    solution: ['⋯ → Flag entity → Conflict Of Interest → reason → Close.', 'Users → ⋯ → Edit user information → new phone → Save changes.', 'Users → ⋯ → Verify mobile number ownership.'],
    relatedArticle: 'entity-actions',
  },
  {
    id: 'profile-request-documents',
    title: 'Request documents from the Entity Profile',
    difficulty: 'Easy',
    caseId: 'CS-1863',
    entityIds: ['32226'],
    startRoute: '/entities/32226?tab=documents',
    context: 'The company of CS-1863 must send its Chamber of Commerce certificate. You are on its Entity Profile.',
    objective: 'Request the document from the profile and confirm the Due Diligence case shows the same request.',
    tasks: [
      { id: 'request', label: 'Request the Chamber of Commerce document', hint: 'Documents → Request documents → Chamber of Commerce → Send request.', check: (c) => !!c.entityOf('CS-1863')?.complianceRequests?.some((r) => r.docType === 'Chamber of Commerce') },
      { id: 'case', label: 'Find the Pending row in CS-1863’s Documents tab', hint: 'Cases tab → CS-1863 → Documents.', check: (c) => c.path.startsWith('/cases/CS-1863') && c.path.includes('tab=documents') && c.dom('compliance-row-pending') },
    ],
    solution: ['Entity Profile → Documents → Request documents → Chamber of Commerce → Send request.', 'Cases → CS-1863 → Documents: the same Pending row.'],
    relatedArticle: 'compliance-documents',
  },
];
