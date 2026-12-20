// English wording for the Create case and Entity Profile walkthroughs. Keys match ../toursPhase3.ts.
import type { TourContent } from '../i18n';

export const EN_PHASE3: TourContent = {
  'create-case': {
    title: 'Create a case manually',
    summary: 'Open a Due Diligence case for a registered company yourself, see the duplicate check, and find the new case.',
    steps: {
      button: {
        title: 'Create case',
        body: 'Operations can open a Due Diligence case without waiting for the borrower to finish onboarding — for example when Sales refers a company. Only Due Diligence can be created manually.',
        action: 'Click Create case.',
      },
      entity: {
        title: 'Select the entity',
        body: 'Search by entity name, ID or CR. The company must already be registered in Manafa.',
        action: 'Open Entity, search for "Suhool" and select Suhool Foods.',
      },
      check: {
        title: 'Duplicate check',
        body: 'CLM checks for an existing Due Diligence case. A company can only have one DD case — Open, In Progress, Need Info or Closed. If one exists you see its Case ID and an Open case link, and Create case stays disabled. Here none exists, so you can create one. Notice the onboarding badge: incomplete onboarding does not block creation.',
      },
      submit: {
        title: 'Create the case',
        body: 'Case type is fixed to Due Diligence.',
        action: 'Click Create case.',
      },
      workspace: {
        title: 'Your new case',
        body: 'CLM opened the new Due Diligence case. It starts Open and unassigned. The automated checks (SPL, ZATCA, AML, AOA) run when someone moves it to In Progress, as for any DD case.',
      },
      activity: {
        title: 'Audit trail',
        body: 'Manual creation is recorded with who created the case and when.',
        action: 'Open the Activity Log tab.',
      },
      'entity-link': {
        title: 'Linked to the entity',
        body: 'The case is linked to the company you selected. The client name opens its Entity Profile, where the case also appears under Cases.',
      },
    },
  },
  'entity-profile': {
    title: 'Explore the Entity Profile',
    summary: 'Find a company in Client Registry and tour its profile: header, actions, tabs and the information rail.',
    steps: {
      registry: {
        title: 'Client Registry → Entities',
        body: 'Every registered company is listed here. Search by client ID, name, CR or unified number.',
      },
      open: {
        title: 'Open a company',
        body: 'The client name opens the Entity Profile. The same link appears in the Case Queue and in every case.',
        action: 'Click the client name of Client ID 32102.',
      },
      header: {
        title: 'Profile header',
        body: 'Entity name with its unified number, client type and registry status, the Profile ID and Entity ID, and the ⋯ menu with Flag entity, Password reset and Block entity.',
      },
      tabs: {
        title: 'Sections',
        body: 'Overview, Ownership & Management, Signing Authority, Users, Bank Information, Cases and Documents. The profile brings together information that used to live on separate admin pages.',
      },
      overview: {
        title: 'Overview',
        body: 'KYB, KYC, national address, VAT & Zakat, activity licenses, AML and workforce. These sections are the same records the Due Diligence case uses: an update in one place shows in the other.',
      },
      rail: {
        title: 'Flags, warnings, consent and activity',
        body: 'Entity Flags shows any flag raised on the company. Entity Warnings lists items that need attention, with a link to the related case. Recent activity tells the company’s story — cases, documents, users, ownership.',
      },
      ownership: {
        title: 'Ownership & Management',
        body: 'Owners & Executives from Wathq, the ownership hierarchy, every Wathq snapshot (newest first) and the change history. Ownership is read-only here — it comes from Wathq.',
      },
      users: {
        title: 'Users',
        body: 'Users linked to the company, with their designation, account status and source. Add user, and each row’s ⋯ menu, give you the user actions. Personal values stay masked until you reveal them.',
      },
      cases: {
        title: 'Cases',
        body: 'Every CLM case for this company — active and closed — from the same records as the Case Queue. Click a Case ID to open the case.',
      },
      documents: {
        title: 'Documents',
        body: 'Documents from all of the company’s cases plus requested compliance documents. You can upload, request, view, download and archive.',
      },
    },
  },
  'manage-entity': {
    title: 'Manage entity information',
    summary: 'Flag a company, edit a user’s information and open the signing authority for editing — all from the Entity Profile.',
    steps: {
      menu: {
        title: 'Entity actions',
        body: 'The ⋯ menu holds actions on the whole company: Flag entity, Password reset and Block entity. Flagging marks the company for attention without restricting access.',
        action: 'Open ⋯ and choose Flag entity.',
      },
      flag: {
        title: 'Flag Entity',
        body: 'Both Flag Type and Reason of Flag are required (the screen shows an asterisk only on Flag Type). Submit with the button labelled Close, as in CLM.',
        action: 'Choose a Flag Type, write a reason, then click Close.',
      },
      flagged: {
        title: 'Flag recorded',
        body: 'The flag appears in Entity Flags with who raised it and when, and in Recent activity.',
      },
      user: {
        title: 'User actions',
        body: 'Each user row has Edit user information, Check sanction list, See sanction response and Verify mobile number ownership.',
        action: 'Open ⋯ on a user row and choose Edit user information.',
      },
      edit: {
        title: 'Edit user information',
        body: 'User name and Phone number are required. Date of birth comes from a verified source and can’t be edited. Use invented values only.',
        action: 'Change a value and click Save changes.',
      },
      signing: {
        title: 'Signing Authority',
        body: 'In the profile, Signing Authority opens read-only. Edit unlocks it, with the same rules as in the Due Diligence case.',
        action: 'Click Edit.',
      },
      synced: {
        title: 'One configuration',
        body: 'This is the same signing authority the Due Diligence case uses. Saving here updates the case — and the Required Before Closing card — immediately. Click Cancel if you don’t want to change it now.',
      },
    },
  },
  'entity-case-link': {
    title: 'Entity Profile and cases',
    summary: 'Move from a case to its company and back, and see that both show the same records.',
    steps: {
      'from-case': {
        title: 'From the case to the company',
        body: 'Every case is linked to one entity. The client name in Entity Details opens the Entity Profile.',
        action: 'Click the client name.',
      },
      'cases-tab': {
        title: 'The company’s cases',
        body: 'The Cases tab lists every case linked to this company.',
        action: 'Open the Cases tab.',
      },
      'same-records': {
        title: 'Same records as the queue',
        body: 'These rows are the same cases as the Case Queue — no copies. Status, assignee and resolution update here as soon as they change on the case.',
      },
      back: {
        title: 'Back to the case',
        body: 'Open the case from here.',
        action: 'Click CS-1845.',
      },
      sync: {
        title: 'Changes flow both ways',
        body: 'Sections like KYC, address, signing authority and activity licenses are shared. Complete them in the case or in the Entity Profile — the Required Before Closing card reflects either.',
      },
    },
  },
};
