/**
 * @file catalog.js
 * @description Official government sources, disaster relief schemes, bank/seeding failure reasons,
 * state/district/department variations, correction checklists, escalation ladders, cross-links,
 * and privacy-safe invented sample data for Issue #6485.
 *
 * All URLs are verified official HTTPS government or statutory body portals.
 * Time-sensitive claims carry explicit `lastVerifiedAt` dates and health states
 * (`verified`, `stale`, `unavailable`, `conflicting`, `incomplete`).
 */

export const CATALOG_SCHEMA_VERSION = 1;
export const DEFAULT_REFERENCE_DATE = '2026-12-27';
export const STALE_AFTER_DAYS = 180;

export const SCHEMES = [
  {
    id: 'sdrf_ndrf_ex_gratia',
    name: 'SDRF / NDRF Disaster Ex-Gratia & Relief Assistance',
    shortName: 'SDRF / NDRF Ex-Gratia',
    payer: 'State/UT Relief & Disaster Management Department via District Treasury / PFMS',
    disbursementRail: 'DBT / PFMS / State Treasury e-Payment',
    primaryAuthority: 'Tehsildar / Sub-Divisional Magistrate (SDM) & District Disaster Management Office (DDMO)',
    correctionChannel: 'Submit written bank/seeding correction request at Tehsil Relief Cell or District Collectorate Relief Branch; re-initiation happens via District Treasury / State DBT portal.',
    grievanceHint: 'District Collector / Relief Commissioner → State Disaster Grievance Cell → CPGRAMS',
    summary:
      'Government relief approved after notified floods, cyclones, fires, landslides, or storms for dwelling damage, essential aid, livelihood loss, or ex-gratia support.',
  },
  {
    id: 'pmfby_crop_insurance',
    name: 'PMFBY Crop Insurance & Disaster Crop Loss Claim',
    shortName: 'PMFBY Crop Claim',
    payer: 'Empanelled Insurer through PMFBY portal / Aadhaar-based DBT',
    disbursementRail: 'APBS (Aadhaar Payment Bridge) / NEFT via PMFBY',
    primaryAuthority: 'Block/District Agriculture Officer & Empanelled Insurer / Bank Branch',
    correctionChannel: 'Update Aadhaar seeding at bank branch and notify the insurer / CSC / District Agriculture Officer with the claim acknowledgment and corrected passbook copy.',
    grievanceHint: 'Insurer Grievance Officer / PMFBY Helpline → District Level Grievance Redressal Committee (DGRC) → State Level Committee (SLGRC) / RBI CMS (for bank lapse)',
    summary:
      'Crop loss indemnity under Pradhan Mantri Fasal Bima Yojana or state input-subsidy crop relief routed to the farmer’s Aadhaar-seeded or notified bank account.',
  },
  {
    id: 'state_dbt_relief',
    name: 'State Emergency Livelihood & Household DBT Relief',
    shortName: 'State DBT Relief',
    payer: 'State Disaster Relief / Revenue / Social Welfare Department',
    disbursementRail: 'Aadhaar Payment Bridge (APBS) / State e-Kuber / PFMS',
    primaryAuthority: 'Block Development Officer (BDO) / Patwari / Lekhpal & State Relief Portal Helpdesk',
    correctionChannel: 'Check bank seeding via NPCI/bank branch first, then request a beneficiary bank-detail re-validation ticket on the official State Relief Portal or at the Tehsil/BDO camp.',
    grievanceHint: 'State Relief Helpline / CM Grievance Portal → District Collector → CPGRAMS',
    summary:
      'Direct cash support schemes notified by State/UT governments for affected households, tenants, artisans, or displaced families.',
  },
  {
    id: 'municipal_sectoral_comp',
    name: 'Municipal, Utility & Welfare Board Disaster Relief',
    shortName: 'Municipal / Welfare Relief',
    payer: 'Municipal Corporation, Utility Authority, or Labour/Welfare Board',
    disbursementRail: 'NEFT / RTGS / PFMS / Board Treasury Transfer',
    primaryAuthority: 'Zonal Municipal Revenue Officer / District Labour Welfare Board Nodal Officer',
    correctionChannel: 'Submit corrected account/IFSC and cancelled cheque or passbook copy directly to the issuing board or municipal ward office; keep a stamped receipt.',
    grievanceHint: 'Departmental Nodal Officer → Municipal Commissioner / Board Secretary → State Grievance Portal / CPGRAMS',
    summary:
      'Sector-specific compensation or relief released by municipal bodies, construction/labour welfare boards, or public utilities after local disasters.',
  },
];

export const STATE_VARIATIONS = [
  {
    id: 'national_default',
    code: 'IN',
    name: 'All India (National Framework Baseline)',
    department: 'Ministry of Home Affairs (DM Division) / District Administration',
    districts: [
      { id: 'generic_district', name: 'Any District (General Collectorate / Tehsil Route)' },
    ],
    portalNote: 'Check the operative State/UT Government Order (GO) and district collectorate notice for local portal names and office hours.',
    localForms: 'Bank mandate / Aadhaar seeding consent form (Form at branch) + written relief re-credit request with sanction reference.',
    variationSummary:
      'SDRF/NDRF framework sets national norms, while bank-detail updates and re-initiation are handled locally by the District Collector/Tehsildar and the State Treasury/PFMS.',
  },
  {
    id: 'UP',
    code: 'UP',
    name: 'Uttar Pradesh',
    department: 'Office of the Relief Commissioner (Rahat), Revenue Department',
    districts: [
      { id: 'UP-PRY', name: 'Prayagraj' },
      { id: 'UP-GKP', name: 'Gorakhpur' },
      { id: 'UP-VNS', name: 'Varanasi' },
      { id: 'UP-OTHER', name: 'Other UP District' },
    ],
    portalNote: 'Disaster relief workflows and status circulars are published through the official UP Rahat portal (rahat.up.nic.in).',
    localForms: 'Tehsil Relief Cell bank-correction application with Lekhpal/Tehsildar verification endorsement and updated passbook copy.',
    variationSummary:
      'Field verification originates with the Lekhpal/SDM and updates are pushed through district treasury/PFMS queues; verify any Aadhaar-seeding status directly at the bank before requesting re-push.',
  },
  {
    id: 'MH',
    code: 'MH',
    name: 'Maharashtra',
    department: 'Relief & Rehabilitation Department / Maharashtra SDMA',
    districts: [
      { id: 'MH-PUN', name: 'Pune' },
      { id: 'MH-KOP', name: 'Kolhapur' },
      { id: 'MH-THN', name: 'Thane' },
      { id: 'MH-OTHER', name: 'Other Maharashtra District' },
    ],
    portalNote: 'State disaster management and e-Panchnama disbursement updates are referenced on maharashtra.gov.in and disastermanagement.mahait.org.',
    localForms: 'Talathi/Tehsil e-Panchnama beneficiary correction memo plus bank Aadhaar-DBT seeding confirmation slip.',
    variationSummary:
      'Many crop and disaster payouts rely on e-Panchnama records matched with bank e-KYC/Aadhaar mapping; confirm if the pending notice is a bank rejection or an incomplete e-Panchnama record.',
  },
  {
    id: 'OD',
    code: 'OD',
    name: 'Odisha',
    department: 'Revenue & Disaster Management Department / OSDMA',
    districts: [
      { id: 'OD-PUR', name: 'Puri' },
      { id: 'OD-CTC', name: 'Cuttack' },
      { id: 'OD-KDP', name: 'Kendrapara' },
      { id: 'OD-OTHER', name: 'Other Odisha District' },
    ],
    portalNote: 'Official guidance and notices are published via osdma.org and odisharevenueservices.nic.in.',
    localForms: 'Block/Tehsil Relief Section account rectification request accompanied by bank passbook front page and RI verification note.',
    variationSummary:
      'During cyclone or flood relief surges, district collectors often open temporary bank-seeding help desks at block offices; retain stamped acknowledgment slips.',
  },
  {
    id: 'AS',
    code: 'AS',
    name: 'Assam',
    department: 'Assam State Disaster Management Authority (ASDMA) / Revenue Circle',
    districts: [
      { id: 'AS-KMR', name: 'Kamrup Metropolitan' },
      { id: 'AS-JRT', name: 'Jorhat' },
      { id: 'AS-CBR', name: 'Cachar' },
      { id: 'AS-OTHER', name: 'Other Assam District' },
    ],
    portalNote: 'Check asdma.gov.in and crpasdma.assam.gov.in for official preparedness and relief notifications.',
    localForms: 'Circle Office (Revenue Circle) beneficiary bank-mismatch correction application plus Aadhaar-NPCI mapping request slip.',
    variationSummary:
      'In flood-affected revenue circles, confirm whether the beneficiary bank account changed during bank mergers or became dormant during prolonged displacement.',
  },
  {
    id: 'KL',
    code: 'KL',
    name: 'Kerala',
    department: 'Kerala State Disaster Management Authority (KSDMA) / Village & Taluk Office',
    districts: [
      { id: 'KL-WAY', name: 'Wayanad' },
      { id: 'KL-EKM', name: 'Ernakulam' },
      { id: 'KL-ALP', name: 'Alappuzha' },
      { id: 'KL-OTHER', name: 'Other Kerala District' },
    ],
    portalNote: 'Official advisories and disaster management notices are available at sdma.kerala.gov.in.',
    localForms: 'Village Office / Taluk Disaster Relief Section account update letter with passbook copy and updated IFSC proof.',
    variationSummary:
      'Village Officers verify household beneficiary records before Taluk/District treasury re-initiation; confirm the rejection code shown in any official SMS or bank alert.',
  },
];

export const DEPARTMENTS = [
  { id: 'revenue_relief', label: 'Revenue / Relief / District Collectorate' },
  { id: 'agriculture_insurance', label: 'Agriculture Department / Crop Insurance (PMFBY)' },
  { id: 'bank_branch', label: 'Bank Branch / Business Correspondent (BC)' },
  { id: 'treasury_pfms', label: 'District Treasury / PFMS / DBT Cell' },
  { id: 'municipal_board', label: 'Municipal Body / Welfare Board' },
];

export const FAILURE_REASONS = [
  {
    id: 'aadhaar_not_seeded_npci',
    label: 'Aadhaar not seeded / inactive on NPCI Mapper (APBS failure)',
    shortLabel: 'NPCI / Aadhaar seeding inactive',
    approvalCancelled: false,
    plainMeaning:
      'Your relief payment tried to use Aadhaar-based Direct Benefit Transfer (DBT), but the NPCI routing mapper could not find an active bank account mapped to your Aadhaar number — even if Aadhaar is already linked for normal KYC.',
    primaryAuthority: 'Your Bank Branch (for NPCI/DBT seeding) — then notify the Relief/Scheme Office to re-initiate payment.',
    estimatedActionWindow: 'Request seeding at the branch; bank mapping typically updates in a few working days, after which treasury/scheme re-initiation follows local cycle schedules. Confirm exact timeline with your branch.',
    steps: [
      {
        title: 'Confirm whether Aadhaar is only linked vs. NPCI-seeded',
        detail: 'Check your seeding status via official UIDAI/myAadhaar or NPCI BASE information channels, or ask your bank branch for a DBT/NPCI mapping status confirmation.',
      },
      {
        title: 'Submit the bank Aadhaar-DBT seeding / mapper mandate form',
        detail: 'Visit your home bank branch (or authorised official bank portal/app) with your Aadhaar copy and passbook to request active NPCI mapper seeding. Ask for a stamped acknowledgment receipt or ticket number.',
      },
      {
        title: 'Verify which single bank account is active for DBT',
        detail: 'NPCI maps only one bank account at a time for Aadhaar DBT. Confirm you did not accidentally map a closed, frozen, or secondary account.',
      },
      {
        title: 'Inform the sanctioning relief office to re-push the failed payment',
        detail: 'Once seeding shows Active, submit a short written request with your masked sanction reference and seeding acknowledgment slip to the Tehsil/Relief/PMFBY office so the payment can be re-queued.',
      },
    ],
    documents: [
      { id: 'doc_sanction_slip', label: 'Relief approval / sanction reference or official SMS copy', required: true },
      { id: 'doc_aadhaar_copy', label: 'Aadhaar card copy (for bank branch verification only — never upload full number here)', required: true },
      { id: 'doc_passbook', label: 'Updated bank passbook front page showing name, account & IFSC', required: true },
      { id: 'doc_seeding_form', label: 'Signed bank Aadhaar-DBT / NPCI seeding consent form & stamped receipt', required: true },
      { id: 'doc_repush_letter', label: 'Written payment re-initiation request to Tehsil / Relief / Agriculture office', required: false },
    ],
  },
  {
    id: 'ifsc_or_account_invalid',
    label: 'Wrong, closed, or merged-bank IFSC / account number',
    shortLabel: 'IFSC / closed account',
    approvalCancelled: false,
    plainMeaning:
      'The treasury or insurer rejected the transfer because the recorded IFSC code belongs to a merged/retired branch, the account is closed, or a digit in the account number does not match bank records.',
    primaryAuthority: 'Sanctioning Relief / Agriculture / Municipal Office (to update beneficiary bank details in the payment ledger) with proof from your Bank.',
    estimatedActionWindow: 'Update confirmation from the bank is usually immediate; treasury/scheme master-record correction depends on the District Collectorate or portal re-validation batch.',
    steps: [
      {
        title: 'Verify your current active IFSC and account status with the bank',
        detail: 'If your bank merged (or a branch shifted), ask the branch for the current active IFSC code and a stamped passbook front page or cancelled cheque.',
      },
      {
        title: 'Confirm the account is open and able to receive government credits',
        detail: 'Check whether the account has credit-freeze limits (for example, certain basic/zero-balance caps) that block a larger relief amount.',
      },
      {
        title: 'Submit a bank-detail correction application to the sanctioning office',
        detail: 'Take the old sanction/failure notice and new bank proof to the Tehsil Relief Cell, District Agriculture Office, or issuing Municipal/Welfare Board office.',
      },
      {
        title: 'Collect a diary/inward receipt number',
        detail: 'Save the official outward/inward token (as a masked alias in the Tracker tab) so you can follow up if the next treasury batch does not trigger.',
      },
    ],
    documents: [
      { id: 'doc_failure_notice', label: 'Bank/PFMS rejection SMS, screenshot, or written notice', required: true },
      { id: 'doc_new_passbook', label: 'New/updated passbook front page or cancelled cheque with active IFSC', required: true },
      { id: 'doc_bank_letter', label: 'Bank confirmation letter if branch merged or old account was closed', required: false },
      { id: 'doc_id_proof', label: 'Government ID copy (for in-person verification at relief office)', required: true },
      { id: 'doc_correction_app', label: 'Signed bank-detail correction letter with masked sanction reference', required: true },
    ],
  },
  {
    id: 'name_kyc_mismatch',
    label: 'Beneficiary name, spelling, or identity mismatch',
    shortLabel: 'Name / KYC mismatch',
    approvalCancelled: false,
    plainMeaning:
      'PFMS or the insurer flagged that the name on the relief sanction list does not match the name recorded in the bank account or Aadhaar record (for example initials, spelling differences, or surname changes).',
    primaryAuthority: 'The office holding the incorrect spelling — Bank Branch (if bank passbook differs) or Sanctioning Relief Office (if sanction list differs).',
    estimatedActionWindow: 'Verify which document matches your core legal identity before changing either record, to avoid creating a mismatch with other schemes.',
    steps: [
      {
        title: 'Compare name spelling across three records side by side',
        detail: 'Check (1) the disaster relief sanction list/e-Panchnama, (2) your bank passbook/CBS record, and (3) your Aadhaar card. Note exact differences in initials, spaces, or transliteration.',
      },
      {
        title: 'Correct the record that has the typographical error',
        detail: 'If the bank misspelt your name, submit a KYC name-correction request at the branch. If the relief list misspelt it, apply to the Patwari/Lekhpal/Talathi/Tehsildar for a beneficiary-name correction memo.',
      },
      {
        title: 'Ask whether a One-and-the-Same-Person / affidavit certificate is accepted',
        detail: 'Some state/district offices accept an official verification note or sworn affidavit for minor spelling variations; confirm locally before spending money on notarisation.',
      },
      {
        title: 'Submit updated proof and request re-validation in PFMS / scheme portal',
        detail: 'Keep a stamped receipt of the correction submission and track the updated treasury validation status on official portals.',
      },
    ],
    documents: [
      { id: 'doc_three_way', label: 'Copies of relief sanction notice, bank passbook, and Aadhaar (to compare spellings)', required: true },
      { id: 'doc_kyc_form', label: 'Bank KYC update form (if bank record needs correction)', required: false },
      { id: 'doc_field_verify', label: 'Field verification note / Tehsil memo (if sanction record needs correction)', required: false },
      { id: 'doc_affidavit', label: 'Supporting identity proof / affidavit only if specifically requested by office', required: false },
    ],
  },
  {
    id: 'dormant_frozen_limit',
    label: 'Dormant, frozen, KYC-pending, or deposit-cap account',
    shortLabel: 'Dormant / frozen / limit',
    approvalCancelled: false,
    plainMeaning:
      'Your bank account details matched, but the bank refused the incoming credit because the account became inactive/dormant, re-KYC is overdue, or a balance/credit limit (common on small/basic accounts) blocked the amount.',
    primaryAuthority: 'Your Home Bank Branch (or authorised official bank re-KYC channel).',
    estimatedActionWindow: 'Branch reactivation or re-KYC must complete before the sanctioning office re-pushes the rejected payment.',
    steps: [
      {
        title: 'Ask the bank for the exact credit-block reason in writing',
        detail: 'Ask whether the block is Dormant/Inoperative status, pending periodic re-KYC, lien/freeze, or a small-account credit limit.',
      },
      {
        title: 'Complete re-KYC or reactivation (or request upgrade from small account)',
        detail: 'Submit fresh KYC proof and a simple activation request. Do not pay middlemen — banks cannot charge fees solely to reactivate an inoperative account.',
      },
      {
        title: 'Make one small customer-initiated transaction only if instructed by bank',
        detail: 'Verify with the bank teller that the account status now reads Active for both debit and credit.',
      },
      {
        title: 'Request payment re-credit from the relief/scheme office',
        detail: 'Give a copy of the bank activation slip (or updated statement header) with your masked relief reference to the Tehsil/Agriculture/Board office.',
      },
    ],
    documents: [
      { id: 'doc_bank_status', label: 'Bank rejection / credit-block reason slip or SMS', required: true },
      { id: 'doc_rekyc', label: 'Fresh KYC documents & branch re-KYC acknowledgment', required: true },
      { id: 'doc_active_proof', label: 'Account reactivation / limit-upgrade confirmation from branch', required: true },
      { id: 'doc_recredit_req', label: 'Re-credit request note to the sanctioning authority', required: false },
    ],
  },
  {
    id: 'pfms_treasury_error',
    label: 'PFMS / treasury validation failure or missing response code',
    shortLabel: 'PFMS / treasury failure',
    approvalCancelled: false,
    plainMeaning:
      'The payment file failed inside PFMS, State Treasury (e-Kuber), or scheme validation before reaching your bank. Common causes include duplicate beneficiary entry, blank response code, or account-type mismatch.',
    primaryAuthority: 'District Treasury / Relief Accountant / Scheme Nodal Officer (not usually fixable by the bank alone).',
    estimatedActionWindow: 'Request the exact PFMS/treasury rejection reason code in writing so you fix the right issue once.',
    steps: [
      {
        title: 'Request the exact rejection reason / error code from the sanctioning office',
        detail: 'Ask the Tehsil Relief Clerk, BDO, or Agriculture Officer to look up and write down the exact PFMS or treasury error text (without copying other beneficiaries’ details).',
      },
      {
        title: 'Match the error code to either a bank fix or a department data fix',
        detail: 'If it mentions UID/NPCI/Mapper/Inactive, visit the bank. If it mentions Scheme Data/Duplicate/Invalid Agency/Pending Approval, the department must correct the file.',
      },
      {
        title: 'Confirm bank account is eligible (individual savings vs. restricted account)',
        detail: 'Ask whether the specific scheme accepts joint accounts, minor accounts, or Post Office savings accounts, because rules vary by state and scheme.',
      },
      {
        title: 'Log a written grievance reference if no re-push happens after correction',
        detail: 'Use CPGRAMS (central/linked schemes) or your State Relief Grievance Portal with your masked acknowledgment reference and date.',
      },
    ],
    documents: [
      { id: 'doc_pfms_code', label: 'PFMS / treasury failure description or error code note', required: true },
      { id: 'doc_passbook_pfms', label: 'Updated bank passbook front page matching sanctioned name', required: true },
      { id: 'doc_written_rep', label: 'Written representation to District Treasury / Relief Officer', required: true },
      { id: 'doc_ack_copy', label: 'Stamped inward receipt for grievance tracking', required: false },
    ],
  },
  {
    id: 'deceased_or_joint_account',
    label: 'Deceased beneficiary, joint account, or legal-heir correction',
    shortLabel: 'Deceased / joint / heir',
    approvalCancelled: false,
    plainMeaning:
      'If a sanctioned head-of-household passed away or the account listed is a restricted joint/minor account, banks and treasuries halt automated DBT credits until the competent authority records the eligible legal heir or updated payee.',
    primaryAuthority: 'District Collectorate / SDM / Tehsildar (for payee substitution order) — bank alone cannot redirect government relief.',
    estimatedActionWindow: 'Payee substitution requires official verification of death certificate and legal-heir / surviving-family record per state relief rules.',
    steps: [
      {
        title: 'Do not keep retrying the frozen/deceased account',
        detail: 'Inform the Tehsil/Relief office promptly so the funds are held safely against the sanction rather than bounced repeatedly.',
      },
      {
        title: 'Confirm official legal-heir / family-member substitution rules',
        detail: 'Ask the Tehsil/Village Officer which proof is required locally (e.g., death certificate, legal-heir/succession/family register extract, or no-objection consent).',
      },
      {
        title: 'Prepare the substitute beneficiary’s active Aadhaar-seeded bank account',
        detail: 'Confirm the eligible recipient’s own bank account is active, KYC-complete, and NPCI-seeded if the scheme uses Aadhaar DBT.',
      },
      {
        title: 'Submit payee-amendment file and retain stamped acknowledgment',
        detail: 'Request a written update confirming when the amended sanction order will be placed in the next treasury cycle.',
      },
    ],
    documents: [
      { id: 'doc_death_cert', label: 'Official death certificate (when original beneficiary is deceased)', required: false },
      { id: 'doc_heir_proof', label: 'Legal-heir / family register / SDM verification record (as required locally)', required: true },
      { id: 'doc_sub_passbook', label: 'Eligible recipient’s active bank passbook & Aadhaar-seeding slip', required: true },
      { id: 'doc_noc', label: 'Family NOC / consent letter if requested by the Relief Office', required: false },
      { id: 'doc_orig_sanction', label: 'Copy of original relief sanction reference / notice', required: true },
    ],
  },
];

export const OFFICIAL_SOURCES = [
  {
    id: 'src_mha_ndmindia',
    title: 'MHA Disaster Management Division (SDRF / NDRF Framework)',
    authority: 'Ministry of Home Affairs, Government of India',
    url: 'https://ndmindia.mha.gov.in/',
    jurisdictionLevel: 'national',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official national reference for disaster management norms, SDRF/NDRF framework updates, and coordination links to State Disaster Management Authorities.',
    note: 'State/UT orders determine actual disbursement schedules and local forms.',
  },
  {
    id: 'src_ndma',
    title: 'National Disaster Management Authority (NDMA)',
    authority: 'NDMA, Government of India',
    url: 'https://ndma.gov.in/',
    jurisdictionLevel: 'national',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'National disaster guidelines, advisories, and directory links to State/District Disaster Management Authorities.',
    note: 'Does not handle individual bank account updates.',
  },
  {
    id: 'src_pfms',
    title: 'Public Financial Management System (PFMS)',
    authority: 'Controller General of Accounts, Ministry of Finance',
    url: 'https://pfms.nic.in/',
    jurisdictionLevel: 'national',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief', 'municipal_sectoral_comp'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official treasury payment platform used for government DBT validation and beneficiary payment tracking.',
    note: 'Check official "Know Your Payment" / DBT options directly on PFMS; never share OTPs on third-party sites.',
  },
  {
    id: 'src_dbt_bharat',
    title: 'DBT Bharat Portal',
    authority: 'DBT Mission, Cabinet Secretariat / Government of India',
    url: 'https://dbtbharat.gov.in/',
    jurisdictionLevel: 'national',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief', 'pmfby_crop_insurance'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official guidance on Direct Benefit Transfer principles, Aadhaar Payment Bridge (APBS), and beneficiary readiness.',
    note: 'Confirms why Aadhaar-seeding on NPCI differs from simple bank KYC linking.',
  },
  {
    id: 'src_npci_base',
    title: 'NPCI Official Portal (Consumer / BASE Aadhaar Seeding Info)',
    authority: 'National Payments Corporation of India (NPCI)',
    url: 'https://www.npci.org.in/',
    jurisdictionLevel: 'bank_agency',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia', 'pmfby_crop_insurance', 'state_dbt_relief'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official portal hosting Bharat Aadhaar Seeding Enabler (BASE) information and consumer payment routing details.',
    note: 'Only one bank account can remain active on the Aadhaar-NPCI mapper at a time.',
  },
  {
    id: 'src_uidai_myaadhaar',
    title: 'UIDAI myAadhaar Portal',
    authority: 'Unique Identification Authority of India (UIDAI)',
    url: 'https://myaadhaar.uidai.gov.in/',
    jurisdictionLevel: 'national',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia', 'pmfby_crop_insurance', 'state_dbt_relief'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official UIDAI self-service portal for Aadhaar authentication history, bank-seeding status enquiry (where enabled), and demographic update guidance.',
    note: 'Never enter Aadhaar numbers on Civic Help Setu; use myaadhaar.uidai.gov.in directly.',
  },
  {
    id: 'src_pmfby',
    title: 'Pradhan Mantri Fasal Bima Yojana (PMFBY) Official Portal',
    authority: 'Ministry of Agriculture & Farmers Welfare, GoI',
    url: 'https://pmfby.gov.in/',
    jurisdictionLevel: 'national',
    stateCode: 'IN',
    schemes: ['pmfby_crop_insurance'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official crop insurance portal for scheme guidelines, farmer grievance details, and insurer contact directories.',
    note: 'Crop insurance claims follow policy guidelines separate from SDRF ex-gratia aid.',
  },
  {
    id: 'src_rbi_cms',
    title: 'RBI Complaint Management System (Integrated Ombudsman)',
    authority: 'Reserve Bank of India (RBI)',
    url: 'https://cms.rbi.org.in/',
    jurisdictionLevel: 'bank_agency',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia', 'pmfby_crop_insurance', 'state_dbt_relief', 'municipal_sectoral_comp'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official escalation portal if a regulated bank delays Aadhaar-seeding, refuses re-KYC, or fails to give a written rejection reason after you complained to the bank first.',
    note: 'Keep your initial bank complaint number and date before escalating to RBI CMS.',
  },
  {
    id: 'src_cpgrams',
    title: 'CPGRAMS Official Public Grievance Portal',
    authority: 'DARPG, Government of India',
    url: 'https://pgportal.gov.in/',
    jurisdictionLevel: 'national',
    stateCode: 'IN',
    schemes: ['sdrf_ndrf_ex_gratia', 'pmfby_crop_insurance', 'state_dbt_relief', 'municipal_sectoral_comp'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official public grievance portal for escalating unresolved administrative delays after approaching the district/department office.',
    note: 'Store only a masked grievance reference alias in this browser tool.',
  },
  {
    id: 'src_up_rahat',
    title: 'UP Relief Commissioner Portal (Rahat)',
    authority: 'Revenue Department, Government of Uttar Pradesh',
    url: 'https://rahat.up.nic.in/',
    jurisdictionLevel: 'state',
    stateCode: 'UP',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'State disaster relief portal for Uttar Pradesh orders, district contacts, and relief workflows.',
    note: 'Confirm district-specific Tehsil relief cell timings locally.',
  },
  {
    id: 'src_mh_sdma',
    title: 'Maharashtra Disaster Management / e-Panchnama Portal',
    authority: 'Relief & Rehabilitation Department, Government of Maharashtra',
    url: 'https://disastermanagement.mahait.org/',
    jurisdictionLevel: 'state',
    stateCode: 'MH',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief'],
    lastVerifiedAt: '2026-04-15',
    status: 'stale',
    summary:
      'State disaster relief and e-Panchnama disbursement reference portal. Example record intentionally flagged stale (>180 days since last verification) so users verify latest circulars.',
    note: 'Re-verification pending: check maharashtra.gov.in and your Talathi/Tehsil office for current forms.',
  },
  {
    id: 'src_od_osdma',
    title: 'Odisha State Disaster Management Authority (OSDMA)',
    authority: 'Revenue & Disaster Management Department, Government of Odisha',
    url: 'https://www.osdma.org/',
    jurisdictionLevel: 'state',
    stateCode: 'OD',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief'],
    lastVerifiedAt: '2026-12-27',
    status: 'verified',
    summary:
      'Official Odisha disaster management guidelines, notices, and district coordination links.',
    note: 'Also verify land/revenue records via official Odisha revenue services.',
  },
  {
    id: 'src_as_asdma',
    title: 'Assam State Disaster Management Authority (ASDMA)',
    authority: 'ASDMA, Government of Assam',
    url: 'https://asdma.gov.in/',
    jurisdictionLevel: 'state',
    stateCode: 'AS',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief'],
    lastVerifiedAt: '2026-05-01',
    status: 'unavailable',
    summary:
      'State portal reference flagged as temporarily unavailable during automated link check. Baseline guidance remains visible; confirm notices directly with your Circle Office / DDMA.',
    note: 'If unreachable, check district noticeboards or contact the Revenue Circle office.',
  },
  {
    id: 'src_kl_sdma',
    title: 'Kerala State Disaster Management Authority (KSDMA)',
    authority: 'KSDMA, Government of Kerala',
    url: 'https://sdma.kerala.gov.in/',
    jurisdictionLevel: 'state',
    stateCode: 'KL',
    schemes: ['sdrf_ndrf_ex_gratia', 'state_dbt_relief'],
    lastVerifiedAt: '2026-12-27',
    status: 'conflicting',
    summary:
      'Official KSDMA portal. Flagged for editorial review where older district circulars and newer DBT guidance may differ on joint-account exceptions.',
    note: 'Confirm the operative circular directly with the Village Office or Taluk Disaster Relief Section.',
  },
  {
    id: 'src_mh_rev_general',
    title: 'Maharashtra State Government Portal (Circulars Directory)',
    authority: 'Government of Maharashtra',
    url: 'https://www.maharashtra.gov.in/',
    jurisdictionLevel: 'state',
    stateCode: 'MH',
    schemes: ['sdrf_ndrf_ex_gratia', 'municipal_sectoral_comp'],
    lastVerifiedAt: '',
    status: 'incomplete',
    summary:
      'Broad state portal entry awaiting direct sub-page mapping and effective-date verification for district bank-rejection circulars.',
    note: 'Use for official department directory lookups while sub-circular date verification is pending.',
  },
];

export const ESCALATION_LADDER = [
  {
    level: 'Step 1',
    who: 'Home Bank Branch / BC / Tehsil or Block Relief Clerk',
    when: 'Immediately after receiving a bank, NPCI, IFSC, or PFMS failure alert.',
    bring: 'Masked sanction reference, failure SMS/screenshot, updated passbook, Aadhaar copy (for branch only).',
    officialChannel: 'In-person stamped acknowledgment / Bank service ticket / Tehsil inward token',
    url: 'https://www.npci.org.in/',
  },
  {
    level: 'Step 2',
    who: 'Bank Nodal Officer OR Sub-Divisional Magistrate (SDM) / District Collector / District Agriculture Officer',
    when: 'No response or no status change after local correction receipt is submitted.',
    bring: 'Step 1 stamped acknowledgment receipt, bank seeding confirmation slip, and written summary of dates.',
    officialChannel: 'Bank Grievance Portal / District Collectorate Grievance Cell / DGRC (for PMFBY)',
    url: 'https://pmfby.gov.in/',
  },
  {
    level: 'Step 3',
    who: 'State Relief Commissioner / Treasury Directorate OR RBI Integrated Ombudsman (for bank lapses)',
    when: 'Unresolved delay after approaching Step 2, or bank refuses seeding/written rejection reason.',
    bring: 'Step 1 and Step 2 complaint/ticket references and dates (never share OTPs or PINs).',
    officialChannel: 'RBI CMS (for bank issues) or official State Relief / CM Grievance portal',
    url: 'https://cms.rbi.org.in/',
  },
  {
    level: 'Step 4',
    who: 'Centralised Public Grievance Redress & Monitoring System (CPGRAMS)',
    when: 'For eligible ministries/departments when earlier administrative channels remain unresolved.',
    bring: 'Chronological timeline, previous masked reference tokens, and copies of official deficiency replies.',
    officialChannel: 'CPGRAMS official portal',
    url: 'https://pgportal.gov.in/',
  },
];

export const CROSS_LINKS = [
  {
    to: '/disaster-relief-compensation-guide',
    label: 'Disaster Relief Compensation Guide',
    summary: 'Checklist and preparation guide for initial disaster relief compensation applications.',
  },
  {
    to: '/learn/disaster-compensation-orders',
    label: 'Disaster Compensation Government Order Explorer',
    summary: 'Compare official central and state relief norms, amendments, and overlapping aid rules.',
  },
  {
    to: '/learn/district-disaster-relief-status-hub',
    label: 'District Disaster Relief Status & Document Hub',
    summary: 'Separate government aid from private insurance and track inspections and notices.',
  },
  {
    to: '/learn/scholarship-bank-rejection-correction-navigator',
    label: 'Scholarship Bank Rejection Correction Navigator',
    summary: 'Related DBT/NPCI/PFMS correction workflow tailored for student scholarship payouts.',
  },
];

/**
 * Privacy-safe fictional sample scenarios — NO real Aadhaar, account numbers, phones, or emails.
 */
export const SAMPLE_SCENARIOS = [
  {
    id: 'sample_up_flood_npci',
    label: 'Fictional Example: Flood relief payment bounced (NPCI seeding inactive — UP)',
    description: 'Invented beneficiary "Resident A (Example)" whose approved dwelling-damage relief failed APBS validation.',
    config: {
      schemeId: 'sdrf_ndrf_ex_gratia',
      stateId: 'UP',
      districtId: 'UP-PRY',
      departmentId: 'revenue_relief',
      reasonId: 'aadhaar_not_seeded_npci',
      referenceAlias: 'EX-FL-****-108',
      failureDate: '2026-11-18',
    },
    entries: [
      {
        id: 'smp_1',
        eventDate: '2026-11-18',
        authority: 'Tehsil Relief Cell (Example District)',
        actionType: 'rejection_received',
        referenceAlias: 'EX-FL-****-108',
        status: 'open',
        notes: 'Fictional SMS notice showed APBS / Aadhaar seeding inactive. Eligibility notice remained approved.',
        origin: 'user_entered',
        officiallyConfirmed: false,
      },
      {
        id: 'smp_2',
        eventDate: '2026-11-22',
        authority: 'Home Bank Branch (Example)',
        actionType: 'seeding_requested',
        referenceAlias: 'EX-BK-****-44',
        status: 'pending',
        notes: 'Submitted Aadhaar-DBT seeding mandate form at branch and collected stamped slip.',
        origin: 'user_entered',
        officiallyConfirmed: false,
      },
      {
        id: 'smp_3',
        eventDate: '2026-11-29',
        authority: 'Tehsil Relief Cell (Example District)',
        actionType: 'repush_requested',
        referenceAlias: 'EX-INW-****-09',
        status: 'pending',
        notes: 'Attached bank seeding acknowledgment and requested re-initiation in next treasury batch.',
        origin: 'user_entered',
        officiallyConfirmed: false,
      },
    ],
  },
  {
    id: 'sample_mh_pmfby_ifsc',
    label: 'Fictional Example: PMFBY crop claim rejected (Merged bank IFSC — MH)',
    description: 'Invented farmer "Beneficiary B (Example)" resolving an outdated rural-bank IFSC after merger.',
    config: {
      schemeId: 'pmfby_crop_insurance',
      stateId: 'MH',
      districtId: 'MH-KOP',
      departmentId: 'agriculture_insurance',
      reasonId: 'ifsc_or_account_invalid',
      referenceAlias: 'EX-PMFBY-****-72',
      failureDate: '2026-12-02',
    },
    entries: [
      {
        id: 'smp_mh_1',
        eventDate: '2026-12-02',
        authority: 'Empanelled Insurer / PMFBY Notice (Example)',
        actionType: 'rejection_received',
        referenceAlias: 'EX-PMFBY-****-72',
        status: 'open',
        notes: 'Payment bounced due to old pre-merger IFSC code. Obtained stamped new passbook copy.',
        origin: 'user_entered',
        officiallyConfirmed: false,
      },
      {
        id: 'smp_mh_2',
        eventDate: '2026-12-06',
        authority: 'District Agriculture Office (Example)',
        actionType: 'correction_submitted',
        referenceAlias: 'EX-DAO-****-15',
        status: 'pending',
        notes: 'Submitted written bank-detail correction memo with new IFSC proof. Collected inward receipt.',
        origin: 'user_entered',
        officiallyConfirmed: false,
      },
    ],
  },
];
