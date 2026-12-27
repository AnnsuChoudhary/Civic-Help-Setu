/**
 * @file catalog.js
 * @description Multi-university reference catalog for Public University Degree Verification,
 * Duplicate Certificate, Official Academic Transcript, and Dispatch Tracking (#6493).
 *
 * Source policy:
 * - Only official university, postal, and statutory regulator URLs are listed.
 * - Portal-homepage links are explicitly labeled as requiring direct lookup of current
 *   Registrar / Examination Branch / Controller of Examinations circulars.
 * - No fixed fee rupees or guaranteed turnaround timelines are fabricated: citizens are
 *   always directed to confirm the current dated fee schedule on the official portal.
 * - Includes representative stale and unavailable source entries so citizens and tests
 *   can verify how the UI handles outdated or unreachable official sources.
 */

export const CATALOG_REFERENCE_DATE = '2026-12-27';
export const SOURCE_STALE_DAYS = 180;

export const NON_SUBMISSION_NOTICE =
  'This guide does not submit university applications, verify degree eligibility, collect payments, or fetch live postal tracking. It helps citizens identify the right authority, official links, required documents, and escalation routes.';

export const PAYMENT_SAFETY_NOTICE =
  'Pay fees only through official university portals, designated bank challans, or authorized university counters published on the university domain. Never pay personal UPI IDs, chat-app links, or middlemen promising fast-track verification or duplicate printing.';

export const PRIVACY_NOTICE =
  'Do not enter passwords, OTPs, PINs, CVVs, Aadhaar/PAN numbers, bank account numbers, or raw certificate scans. Store only non-sensitive tracking metadata locally in your browser.';

export const SERVICE_TYPES = Object.freeze([
  {
    id: 'degree_verification',
    label: 'Degree Verification',
    shortLabel: 'Verification',
    plainExplanation:
      'Formal confirmation by the issuing university that a degree or provisional award is genuine, usually requested by employers, public service commissions, or foreign credential evaluators.',
    whoShouldApply: 'Graduates, employers, or authorized verification agencies following the university rule.',
    typicalOutput: 'Official verification letter, sealed confirmation, or digitally verifiable DigiLocker/NAD award record (where published).',
  },
  {
    id: 'duplicate_certificate',
    label: 'Duplicate Certificate',
    shortLabel: 'Duplicate',
    plainExplanation:
      'Re-issued copy marked "DUPLICATE" when an already-conferred original degree certificate or consolidated marksheet is lost, destroyed, or permanently damaged.',
    whoShouldApply: 'The degree holder whose original certificate was previously issued and is no longer usable or available.',
    typicalOutput: 'Replacement certificate marked DUPLICATE after statutory verification and fee payment.',
  },
  {
    id: 'transcript',
    label: 'Official Academic Transcript',
    shortLabel: 'Transcript',
    plainExplanation:
      'Consolidated university-authenticated record showing subjects, credits, grades/marks, and exam sessions across semesters or years, often issued in sealed, attested envelopes.',
    whoShouldApply: 'Students or alumni applying for higher education, fellowships, licensing, or overseas evaluations.',
    typicalOutput: 'Sealed attested paper envelope or university-issued electronic transcript (where supported).',
  },
  {
    id: 'dispatch_tracking',
    label: 'Dispatch & Re-Dispatch Tracking',
    shortLabel: 'Dispatch Tracking',
    plainExplanation:
      'Tracking whether an approved degree, duplicate certificate, or transcript is awaiting convocation, handed over to an affiliated college, dispatched via India Post, or returned undelivered.',
    whoShouldApply: 'Applicants who have already submitted a request and received an official application or fee reference.',
    typicalOutput: 'Local status log and escalation outline; live parcel tracking must be checked directly on India Post or the university portal.',
  },
]);

export const APPLICANT_CHANNELS = Object.freeze([
  {
    id: 'affiliated_college',
    label: 'Affiliated / Constituent College Student',
    routingExplanation:
      'Many public universities require affiliated-college graduates to get verification or forwarding endorsement from the college Principal or Exam Cell before the university processes the request.',
  },
  {
    id: 'university_department',
    label: 'Direct University Department / Open University',
    routingExplanation:
      'Campus department, autonomous institute, or open-university learners typically submit directly to the Controller of Examinations / Board of Examinations without a college forwarding letter.',
  },
]);

export const DISPATCH_STATUSES = Object.freeze([
  { id: 'not_submitted', label: 'Preparing Documents (Not Submitted)' },
  { id: 'submitted_pending', label: 'Submitted — Under University Review' },
  { id: 'college_forwarding_pending', label: 'Awaiting College Forwarding / Endorsement' },
  { id: 'awaiting_convocation', label: 'Awaiting Convocation / Batch Approval' },
  { id: 'dispatched_in_transit', label: 'Dispatched via Post / Courier' },
  { id: 'returned_undelivered', label: 'Returned to Sender / Undelivered' },
  { id: 'collected', label: 'Collected / Verified / Completed' },
]);

export const NATIONAL_SOURCES = Object.freeze([
  {
    id: 'src_ugc_esamadhaan',
    authority: 'University Grants Commission (UGC)',
    jurisdiction: 'National (All recognized universities in India)',
    title: 'UGC e-Samadhaan — Student Grievance Redressal Portal',
    url: 'https://samadhaan.ugc.ac.in/',
    linkScope: 'statutory_grievance_portal',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    note: 'Official statutory escalation route after internal Examination Branch and SGRC/Ombudsperson follow-up.',
  },
  {
    id: 'src_cpgrams',
    authority: 'Department of Administrative Reforms and Public Grievances (DARPG)',
    jurisdiction: 'National (Central universities and GoI institutions)',
    title: 'CPGRAMS — Public Grievance Portal',
    url: 'https://pgportal.gov.in/',
    linkScope: 'statutory_grievance_portal',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    note: 'Applicable to central universities and institutions under the Government of India.',
  },
  {
    id: 'src_digilocker',
    authority: 'Ministry of Electronics and Information Technology (MeitY)',
    jurisdiction: 'National (Participating Indian universities)',
    title: 'DigiLocker — Digital Academic Awards',
    url: 'https://www.digilocker.gov.in/',
    linkScope: 'digital_wallet',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    note: 'Check if your university has published digitally signed degree/marksheet awards. A user scan is not equivalent.',
  },
  {
    id: 'src_nad',
    authority: 'University Grants Commission / Ministry of Education',
    jurisdiction: 'National',
    title: 'National Academic Depository (NAD)',
    url: 'https://nad.gov.in/',
    linkScope: 'national_regulator',
    lastVerifiedDate: '2026-04-10',
    availability: 'available',
    note: 'Reference portal for university award digitization. Marked older than 180 days so citizens verify current onboarding status.',
  },
  {
    id: 'src_indiapost',
    authority: 'Department of Posts, Government of India',
    jurisdiction: 'National (Postal dispatch tracking)',
    title: 'India Post — Official Consignment Tracking',
    url: 'https://www.indiapost.gov.in/',
    linkScope: 'postal_tracking',
    lastVerifiedDate: '2026-12-18',
    availability: 'available',
    note: 'Use your official Speed Post or Registered Post consignment number directly on India Post; this app does not track parcels live.',
  },
  {
    id: 'src_ugc_main',
    authority: 'University Grants Commission (UGC)',
    jurisdiction: 'National',
    title: 'UGC Official Portal — Regulations & Notices',
    url: 'https://www.ugc.gov.in/',
    linkScope: 'national_regulator',
    lastVerifiedDate: '2026-12-15',
    availability: 'available',
    note: 'Portal homepage for UGC grievance redressal regulations and public notices.',
  },
]);

export const UNIVERSITIES = Object.freeze([
  {
    id: 'sppu',
    name: 'Savitribai Phule Pune University (SPPU)',
    shortName: 'SPPU',
    universityType: 'state_public',
    universityTypeLabel: 'State Public University',
    state: 'Maharashtra',
    district: 'Pune',
    departmentNotes:
      'Board of Examinations & Evaluation (BoEE) handles degree, verification, transcript, and duplicate certificate processing. Affiliated colleges across Pune, Ahmednagar, and Nashik districts may need to endorse applications first.',
    supportsAffiliatedColleges: true,
    primaryAuthority: 'Board of Examinations & Evaluation (BoEE), Savitribai Phule Pune University',
    dispatchModes: ['India Post Speed Post', 'In-person counter collection', 'Affiliated college batch handover', 'DigiLocker (select awards)'],
    officialFeeNote:
      'Fees vary by service (verification, transcript envelope count, duplicate degree, postal re-dispatch) and passing year. Check the latest dated fee circular on the official SPPU Examination portal before paying.',
    officialPaymentChannel: 'Official SPPU online convocation/student portal payment gateway or university-authorized bank challan only.',
    jurisdictionLabel: 'Maharashtra — Pune Division (state public university)',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    portalVerificationNote: 'Portal-level links; locate the latest dated Examination Branch circular for current fees and forms.',
    sources: [
      {
        id: 'sppu_exam',
        authority: 'SPPU Board of Examinations & Evaluation',
        jurisdiction: 'Maharashtra (Pune)',
        title: 'SPPU Examination Section Portal',
        url: 'https://www.unipune.ac.in/university_files/examination.htm',
        linkScope: 'exam_branch',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
      {
        id: 'sppu_main',
        authority: 'Savitribai Phule Pune University',
        jurisdiction: 'Maharashtra (Pune)',
        title: 'SPPU Official Portal (Registrar & SGRC notices)',
        url: 'https://www.unipune.ac.in/',
        linkScope: 'portal_homepage',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
    ],
    escalationLadder: [
      {
        level: 1,
        office: 'Affiliated College Exam Cell / Principal (if applicable)',
        purpose: 'Confirm batch handover, endorsement letter, or forwarding dispatch date.',
        url: 'https://www.unipune.ac.in/university_files/examination.htm',
      },
      {
        level: 2,
        office: 'SPPU Board of Examinations & Evaluation (BoEE)',
        purpose: 'Submit formal inquiry citing application reference, passing year, and official fee receipt.',
        url: 'https://www.unipune.ac.in/university_files/examination.htm',
      },
      {
        level: 3,
        office: 'Registrar / SPPU SGRC & Ombudsperson',
        purpose: 'Escalate unresolved delays beyond published circular timelines with dated follow-up log.',
        url: 'https://www.unipune.ac.in/',
      },
      {
        level: 4,
        office: 'UGC e-Samadhaan Portal',
        purpose: 'External statutory grievance escalation for recognized universities.',
        url: 'https://samadhaan.ugc.ac.in/',
      },
    ],
    serviceGuides: {
      degree_verification: {
        steps: [
          'Check whether the requesting employer/evaluator accepts a DigiLocker award first.',
          'Confirm current verification mode, fee, and form on the SPPU Examination portal.',
          'Submit official verification request with clear copies of degree/provisional and final marksheet through the authorized portal only.',
          'Keep the acknowledgement number and fee receipt date for follow-up.',
        ],
        requiredDocuments: [
          'Copy of conferred degree certificate or provisional passing certificate',
          'Final semester/year marksheet copy',
          'Requesting employer/agency authorization letter (when third-party verification is filed)',
          'Official SPPU fee receipt / challan reference',
        ],
        feeCheckHint: 'Per-certificate verification fee depends on the latest SPPU BoEE fee circular and domestic vs overseas dispatch.',
      },
      duplicate_certificate: {
        steps: [
          'Confirm the original degree was already conferred (do not use this route for pending first-time convocation).',
          'Verify current SPPU notice on supporting proof (affidavit, police loss report, or public notice if prescribed for your passing year).',
          'Get affiliated college endorsement if required for your faculty/year.',
          'Apply via the official SPPU portal/counter and save the official receipt reference.',
        ],
        requiredDocuments: [
          'Duplicate degree application form (latest official format)',
          'All semester/year marksheets or consolidated statement of marks',
          'College forwarding/endorsement letter (for affiliated college students where required)',
          'Supporting affidavit / police loss report (ONLY if mandated by the current SPPU circular)',
          'Official SPPU fee payment receipt',
        ],
        feeCheckHint: 'Duplicate issuance fees vary by certificate age and urgent/normal rules if officially notified; confirm on unipune.ac.in.',
      },
      transcript: {
        steps: [
          'Verify whether your receiving institution requires a sealed paper envelope or accepts electronic transmission.',
          'Prepare clear copies of every semester/year marksheet and confirm syllabus/grade-key rules if needed.',
          'Submit the official transcript application through the college/university channel specified in the current circular.',
          'Track envelope count and postal/collection mode using your acknowledgement number.',
        ],
        requiredDocuments: [
          'Copies of all semester/year marksheets (front and back if grade rules appear on reverse)',
          'Degree certificate or provisional certificate copy',
          'Recipient institution address details (if direct university dispatch is offered)',
          'Official fee receipt covering requested number of transcript sets',
        ],
        feeCheckHint: 'Transcript fee is typically per set plus separate postal charges if dispatched abroad; verify current BoEE schedule.',
      },
      dispatch_tracking: {
        steps: [
          'Check whether your convocation batch was handed over to your affiliated college before reporting a postal delay.',
          'If dispatched via India Post, check consignment status directly on indiapost.gov.in.',
          'If marked returned to sender, record the return reason and confirm address/re-dispatch rules with BoEE.',
          'Use the Escalation tab outline to follow up with dated references.',
        ],
        requiredDocuments: [
          'Application acknowledgement / diary slip reference',
          'Official fee receipt reference and payment date',
          'India Post tracking screenshot/reference (if dispatched)',
          'College non-receipt confirmation note (for affiliated college batches)',
        ],
        feeCheckHint: 'Re-dispatch fees apply only if stated in an official SPPU returned-parcel notice; never pay couriers informally.',
      },
    },
  },
  {
    id: 'university_of_mumbai',
    name: 'University of Mumbai',
    shortName: 'MU',
    universityType: 'state_public',
    universityTypeLabel: 'State Public University',
    state: 'Maharashtra',
    district: 'Mumbai Suburban',
    departmentNotes:
      'Board of Examinations and Evaluation (Examination House, Kalina) processes verification, duplicate degrees, and transcripts. Affiliated colleges often collect conferred degree batches directly from the university.',
    supportsAffiliatedColleges: true,
    primaryAuthority: 'Board of Examinations & Evaluation (BoEE), University of Mumbai',
    dispatchModes: ['Affiliated college batch collection', 'In-person Examination House collection', 'India Post Speed Post', 'Registered Post'],
    officialFeeNote:
      'Current fee rates depend on faculty, passing year, number of attested sets, and whether the degree is collected through a college or Examination House. Check mu.ac.in/examination before paying.',
    officialPaymentChannel: 'Official University of Mumbai payment gateway or authorized bank/cash counter receipt only.',
    jurisdictionLabel: 'Maharashtra — Mumbai Metropolitan Region (state public university)',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    portalVerificationNote: 'Portal-level links; verify the current Examination House circular and office hours before visiting.',
    sources: [
      {
        id: 'mu_exam',
        authority: 'University of Mumbai BoEE',
        jurisdiction: 'Maharashtra (Mumbai Suburban)',
        title: 'University of Mumbai Examination Portal',
        url: 'https://mu.ac.in/examination',
        linkScope: 'exam_branch',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
      {
        id: 'mu_main',
        authority: 'University of Mumbai',
        jurisdiction: 'Maharashtra (Mumbai Suburban)',
        title: 'University of Mumbai Official Portal',
        url: 'https://mu.ac.in/',
        linkScope: 'portal_homepage',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
    ],
    escalationLadder: [
      {
        level: 1,
        office: 'Affiliated College Examination Desk',
        purpose: 'Verify whether your convocation degree batch was already received by the college.',
        url: 'https://mu.ac.in/examination',
      },
      {
        level: 2,
        office: 'MU BoEE / Examination House (Kalina)',
        purpose: 'Follow up with seat number, convocation year, and official receipt reference.',
        url: 'https://mu.ac.in/examination',
      },
      {
        level: 3,
        office: 'MU Registrar / SGRC & Ombudsperson',
        purpose: 'Escalate unresolved delays with your dated communication log.',
        url: 'https://mu.ac.in/',
      },
      {
        level: 4,
        office: 'UGC e-Samadhaan Portal',
        purpose: 'External statutory grievance escalation.',
        url: 'https://samadhaan.ugc.ac.in/',
      },
    ],
    serviceGuides: {
      degree_verification: {
        steps: [
          'Check whether your college/department issues autonomous transcript verification or MU Examination House handles it.',
          'Review current verification fee and submission window on mu.ac.in/examination.',
          'Submit official documents and retain stamped acknowledgement or online receipt.',
        ],
        requiredDocuments: [
          'Copy of degree certificate and final year/semester marksheets',
          'Official employer/agency verification request letter (if third-party)',
          'Official MU fee receipt / challan',
        ],
        feeCheckHint: 'Confirm per-document verification fee on the current MU BoEE notification.',
      },
      duplicate_certificate: {
        steps: [
          'Check separately whether you need a name correction instead of a duplicate degree.',
          'Confirm with your affiliated college Principal whether forwarding attestation is required.',
          'Check current MU affidavit/police report requirements before spending on notarization.',
          'File through the official MU duplicate certificate channel and retain the receipt.',
        ],
        requiredDocuments: [
          'Duplicate degree application form',
          'Affiliated college forwarding letter (where applicable)',
          'Copies of passing marksheets / convocation details (seat number & year)',
          'Affidavit / loss report ONLY if required by current MU circular',
          'Official MU fee payment receipt',
        ],
        feeCheckHint: 'Duplicate fee amounts depend on the current MU BoEE circular; confirm official payee details.',
      },
      transcript: {
        steps: [
          'Note that affiliated colleges often issue semester transcripts for older autonomous/non-autonomous batches while MU Examination House handles university attestation.',
          'Confirm whether your receiving institution accepts college-issued sealed transcripts or mandates university-attested copies.',
          'Keep copies of every marksheet attested/ready as requested in the current notice.',
        ],
        requiredDocuments: [
          'All semester/year marksheet copies',
          'Degree or provisional passing certificate copy',
          'College transcript/forwarding note (if required by MU for your batch)',
          'Official fee receipt for attested sets',
        ],
        feeCheckHint: 'Check whether college fees and MU attestation fees are separate official payments.',
      },
      dispatch_tracking: {
        steps: [
          'Always ask your affiliated college exam desk first if your degree was received in a batch handover.',
          'If dispatched by post, track directly on indiapost.gov.in using the consignment ID.',
          'If returned undelivered, submit tracking evidence to the Convocation Section before requesting re-dispatch.',
        ],
        requiredDocuments: [
          'Application/convocation form acknowledgement reference',
          'Seat number and convocation year note (keep personal IDs private)',
          'Official fee receipt',
          'India Post return tracking proof (if applicable)',
        ],
        feeCheckHint: 'Pay any re-dispatch fee strictly via official MU receipt.',
      },
    },
  },
  {
    id: 'delhi_university',
    name: 'University of Delhi (DU)',
    shortName: 'DU',
    universityType: 'central',
    universityTypeLabel: 'Central University',
    state: 'Delhi',
    district: 'Central Delhi',
    departmentNotes:
      'North and South Campus Examination Branches coordinate degree issuance, digital degrees, verification, and duplicate certificates. Constituent/affiliated colleges handle verification and batch degree distribution for many programmes.',
    supportsAffiliatedColleges: true,
    primaryAuthority: 'Examination Branch, University of Delhi',
    dispatchModes: ['Constituent college collection', 'In-person Examination Branch collection', 'India Post Speed Post', 'DigiLocker / Digital Degree'],
    officialFeeNote:
      'Fees vary for digital vs physical degree, duplicate degree, verification, and official transcripts. Verify the latest dated schedule directly on exam.du.ac.in.',
    officialPaymentChannel: 'Official DU Examination Branch e-payment portal receipt only.',
    jurisdictionLabel: 'NCT of Delhi (central university — CPGRAMS eligible)',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    portalVerificationNote: 'Portal-level links; confirm North vs South Campus counter allocation on exam.du.ac.in.',
    sources: [
      {
        id: 'du_exam',
        authority: 'University of Delhi Examination Branch',
        jurisdiction: 'NCT of Delhi',
        title: 'DU Examination Branch Portal',
        url: 'https://exam.du.ac.in/',
        linkScope: 'exam_branch',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
      {
        id: 'du_main',
        authority: 'University of Delhi',
        jurisdiction: 'NCT of Delhi',
        title: 'University of Delhi Official Portal',
        url: 'https://www.du.ac.in/',
        linkScope: 'portal_homepage',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
    ],
    escalationLadder: [
      {
        level: 1,
        office: 'Constituent College / Department Office',
        purpose: 'Verify endorsement, batch collection, or digital record status.',
        url: 'https://exam.du.ac.in/',
      },
      {
        level: 2,
        office: 'DU Examination Branch (North / South Campus)',
        purpose: 'Escalate with online application ID and official e-payment receipt.',
        url: 'https://exam.du.ac.in/',
      },
      {
        level: 3,
        office: 'DU Registrar / Ombudsperson',
        purpose: 'Formal internal grievance redressal with dated communication log.',
        url: 'https://www.du.ac.in/',
      },
      {
        level: 4,
        office: 'UGC e-Samadhaan & CPGRAMS (Central University)',
        purpose: 'Statutory external escalation for unresolved central university grievances.',
        url: 'https://pgportal.gov.in/',
      },
    ],
    serviceGuides: {
      degree_verification: {
        steps: [
          'Check whether a digitally signed degree or provisional award is already accessible via DigiLocker/DU portal.',
          'Confirm current verification fee and submission mode on exam.du.ac.in.',
          'Submit official verification request with required marksheet/degree copies.',
        ],
        requiredDocuments: [
          'Copy of DU degree certificate / digital degree / provisional certificate',
          'Final marksheet / statement of marks',
          'Employer or credential evaluator request letter (for third-party requests)',
          'Official DU online payment receipt',
        ],
        feeCheckHint: 'Verify domestic vs international verification fee on exam.du.ac.in before paying.',
      },
      duplicate_certificate: {
        steps: [
          'Confirm original degree was already issued; otherwise use the regular/digital degree route.',
          'Verify current DU rules for loss report, affidavit, and newspaper notice (if applicable) on exam.du.ac.in.',
          'Complete constituent college verification if required for your batch/year.',
          'Submit via official DU portal and keep your online receipt reference.',
        ],
        requiredDocuments: [
          'Duplicate degree application form',
          'Supporting affidavit / police loss report (only as per current DU circular)',
          'Copies of statement of marks / provisional certificate',
          'Official DU online fee receipt',
        ],
        feeCheckHint: 'Fee amounts vary by certificate type and year; confirm directly on exam.du.ac.in.',
      },
      transcript: {
        steps: [
          'Verify whether your constituent college or DU Examination Branch issues your programme transcript.',
          'Prepare clear marksheet copies for every semester/year in sequence.',
          'Submit via the official online/counter process and record your acknowledgement reference.',
        ],
        requiredDocuments: [
          'Copies of all semester/year statements of marks',
          'Degree or provisional certificate copy',
          'Envelope/recipient address sheet if sealed dispatch is needed',
          'Official payment receipt',
        ],
        feeCheckHint: 'Check official fee per transcript copy and campus jurisdiction (North vs South Campus).',
      },
      dispatch_tracking: {
        steps: [
          'Check your DU portal status and confirm whether collection is assigned to your college.',
          'For postal dispatches, track directly on indiapost.gov.in.',
          'For unresolved central-university delays, escalate via Registrar/Ombudsperson, then UGC e-Samadhaan or CPGRAMS.',
        ],
        requiredDocuments: [
          'Online application reference number',
          'Official e-payment receipt reference',
          'Postal tracking ID (if dispatched)',
          'College/department confirmation note',
        ],
        feeCheckHint: 'Never pay third-party agents for campus counter collection or expedited delivery.',
      },
    },
  },
  {
    id: 'anna_university',
    name: 'Anna University',
    shortName: 'AU',
    universityType: 'state_technical',
    universityTypeLabel: 'State Technical University',
    state: 'Tamil Nadu',
    district: 'Chennai',
    departmentNotes:
      'Office of the Controller of Examinations (CoE), Guindy, oversees affiliated engineering/architecture colleges across Tamil Nadu as well as university departments (separate endorsement routing applies).',
    supportsAffiliatedColleges: true,
    primaryAuthority: 'Controller of Examinations (CoE), Anna University',
    dispatchModes: ['Affiliated college batch handover', 'In-person CoE counter collection', 'India Post Speed Post', 'Registered Post'],
    officialFeeNote:
      'Fees for transcripts, consolidated marksheet copies, verification, and duplicate degrees are notified by the CoE. Verify current demand draft/online payment rules on coe1.annauniv.edu.',
    officialPaymentChannel: 'Official Anna University CoE portal payment or authorized DD/challan as stated in the current circular.',
    jurisdictionLabel: 'Tamil Nadu — Chennai headquarters (state technical university)',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    portalVerificationNote: 'Portal-level links; confirm affiliated vs university-department instructions separately.',
    sources: [
      {
        id: 'au_coe',
        authority: 'Anna University Controller of Examinations',
        jurisdiction: 'Tamil Nadu (Chennai)',
        title: 'Anna University CoE Portal',
        url: 'https://coe1.annauniv.edu/',
        linkScope: 'exam_branch',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
      {
        id: 'au_main',
        authority: 'Anna University',
        jurisdiction: 'Tamil Nadu (Chennai)',
        title: 'Anna University Official Portal',
        url: 'https://www.annauniv.edu/',
        linkScope: 'portal_homepage',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
    ],
    escalationLadder: [
      {
        level: 1,
        office: 'Affiliated College Principal / Exam Cell (for affiliated colleges)',
        purpose: 'Verify endorsement letter, batch receipt, or register-number details.',
        url: 'https://coe1.annauniv.edu/',
      },
      {
        level: 2,
        office: 'Office of the Controller of Examinations (CoE), Anna University',
        purpose: 'Formal inquiry quoting register number, college code, and official fee/DD reference.',
        url: 'https://coe1.annauniv.edu/',
      },
      {
        level: 3,
        office: 'Registrar / Anna University SGRC & Ombudsperson',
        purpose: 'Escalate unresolved delays with dated follow-up log.',
        url: 'https://www.annauniv.edu/',
      },
      {
        level: 4,
        office: 'UGC e-Samadhaan Portal',
        purpose: 'External statutory grievance escalation.',
        url: 'https://samadhaan.ugc.ac.in/',
      },
    ],
    serviceGuides: {
      degree_verification: {
        steps: [
          'Check current CoE verification procedure and authorized payment mode on coe1.annauniv.edu.',
          'Keep register number, college code, degree certificate, and consolidated grade sheet ready.',
          'Submit official verification request and retain acknowledgement reference.',
        ],
        requiredDocuments: [
          'Degree certificate copy',
          'Consolidated marksheet / grade sheet copy',
          'Authorization/request letter from employer or evaluator (if third-party)',
          'Official CoE payment receipt / DD reference',
        ],
        feeCheckHint: 'Confirm current payee name and per-document verification fee on coe1.annauniv.edu.',
      },
      duplicate_certificate: {
        steps: [
          'Verify whether Principal forwarding is required for your affiliated college.',
          'Confirm current CoE checklist regarding non-traceable certificate / affidavit / police report.',
          'Do not file a duplicate request if you actually need a name/initial spelling correction.',
        ],
        requiredDocuments: [
          'Duplicate degree application form (latest CoE format)',
          'Principal forwarding endorsement (for affiliated college graduates)',
          'Copies of consolidated marksheet / provisional certificate',
          'Non-traceable certificate / affidavit (only if required by current CoE notice)',
          'Official CoE fee payment receipt / DD reference',
        ],
        feeCheckHint: 'Check current duplicate certificate fees directly on coe1.annauniv.edu.',
      },
      transcript: {
        steps: [
          'Verify whether your batch requests transcripts directly from CoE or via your university department.',
          'Prepare sequential copies of all semester marksheets and degree/provisional proof.',
          'Specify sealed envelope count and verify official postal charges if overseas dispatch is requested.',
        ],
        requiredDocuments: [
          'All semester grade sheet / marksheet copies',
          'Consolidated marksheet and degree/provisional certificate copy',
          'Envelope count / recipient address form (if applicable)',
          'Official CoE fee payment receipt',
        ],
        feeCheckHint: 'Check fee per transcript set and official postal charge instructions on coe1.annauniv.edu.',
      },
      dispatch_tracking: {
        steps: [
          'Confirm whether your convocation degree was sent in a bulk batch to your affiliated college.',
          'For individual postal dispatches, track directly on indiapost.gov.in.',
          'Log any returned parcel notice before requesting re-dispatch.',
        ],
        requiredDocuments: [
          'Official application acknowledgement / diary number',
          'Official fee/DD reference number and date',
          'India Post tracking proof (if dispatched)',
          'College batch non-receipt note',
        ],
        feeCheckHint: 'Never transfer re-dispatch charges to personal bank accounts or UPI IDs.',
      },
    },
  },
  {
    id: 'bhu',
    name: 'Banaras Hindu University (BHU)',
    shortName: 'BHU',
    universityType: 'central',
    universityTypeLabel: 'Central University',
    state: 'Uttar Pradesh',
    district: 'Varanasi',
    departmentNotes:
      'Office of the Controller of Examinations handles degrees, verification, transcripts, and duplicate certificates across university faculties, institutes, and affiliated colleges.',
    supportsAffiliatedColleges: true,
    primaryAuthority: 'Office of the Controller of Examinations (CoE), Banaras Hindu University',
    dispatchModes: ['Faculty / affiliated college collection', 'In-person CoE counter collection', 'India Post Speed Post', 'DigiLocker (select awards)'],
    officialFeeNote:
      'Fee schedules vary by certificate type, duplicate issuance, verification, and dispatch destination. Confirm the latest dated CoE notice on bhu.ac.in.',
    officialPaymentChannel: 'Official BHU portal payment receipt or authorized university fee challan only.',
    jurisdictionLabel: 'Uttar Pradesh — Varanasi (central university — CPGRAMS eligible)',
    lastVerifiedDate: '2026-12-20',
    availability: 'available',
    portalVerificationNote: 'Portal-level homepage link; locate the latest Controller of Examinations circular before applying.',
    sources: [
      {
        id: 'bhu_main',
        authority: 'Banaras Hindu University',
        jurisdiction: 'Uttar Pradesh (Varanasi)',
        title: 'BHU Official Portal (CoE, Registrar & SGRC notices)',
        url: 'https://www.bhu.ac.in/',
        linkScope: 'portal_homepage',
        lastVerifiedDate: '2026-12-20',
        availability: 'available',
      },
    ],
    escalationLadder: [
      {
        level: 1,
        office: 'Faculty Dean Office / Affiliated College Principal',
        purpose: 'Confirm endorsement or faculty batch forwarding status.',
        url: 'https://www.bhu.ac.in/',
      },
      {
        level: 2,
        office: 'BHU Controller of Examinations (Degree / Verification Section)',
        purpose: 'Submit formal status inquiry with application reference and fee receipt.',
        url: 'https://www.bhu.ac.in/',
      },
      {
        level: 3,
        office: 'BHU Registrar / SGRC & Ombudsperson',
        purpose: 'Escalate unresolved delays with dated follow-up log.',
        url: 'https://www.bhu.ac.in/',
      },
      {
        level: 4,
        office: 'UGC e-Samadhaan & CPGRAMS (Central University)',
        purpose: 'External statutory escalation for central university grievances.',
        url: 'https://pgportal.gov.in/',
      },
    ],
    serviceGuides: {
      degree_verification: {
        steps: [
          'Check DigiLocker for digitally published awards first.',
          'Locate the latest verification circular on bhu.ac.in under Controller of Examinations.',
          'Submit official verification request with required copies and fee challan/receipt.',
        ],
        requiredDocuments: [
          'Degree/provisional certificate copy',
          'Final marksheet copy',
          'Employer/evaluator verification letter (when third-party)',
          'Official BHU fee receipt / challan',
        ],
        feeCheckHint: 'Confirm current fee and postal/email verification process directly on bhu.ac.in.',
      },
      duplicate_certificate: {
        steps: [
          'Ensure you are not mixing up name correction with lost/duplicate certificate filing.',
          'Verify current BHU CoE requirements for affidavit and police loss report/FIR.',
          'Obtain Faculty/affiliated college forwarding if required and keep official fee proof.',
        ],
        requiredDocuments: [
          'Duplicate degree application form',
          'Faculty Dean / College Principal endorsement (if required)',
          'Copies of marksheets / prior certificate details',
          'Affidavit / FIR or loss report (only if required by current BHU notice)',
          'Official BHU fee challan / receipt',
        ],
        feeCheckHint: 'Confirm current duplicate fee on the latest dated BHU CoE notice.',
      },
      transcript: {
        steps: [
          'Confirm transcript request channel and sealed envelope procedure via BHU CoE.',
          'Compile clear copies of every semester/year marksheet.',
          'Keep official payment receipt and acknowledgement reference for tracking.',
        ],
        requiredDocuments: [
          'All semester/year marksheets',
          'Degree or provisional passing certificate',
          'Recipient institution address sheet (if mailed directly)',
          'Official BHU fee receipt',
        ],
        feeCheckHint: 'Check current transcript fee per copy on bhu.ac.in.',
      },
      dispatch_tracking: {
        steps: [
          'Check faculty/college dispatch status before escalating for postal delay.',
          'Track Speed Post/Registered Post directly on indiapost.gov.in.',
          'Escalate unresolved central-university delays via Registrar, UGC e-Samadhaan, or CPGRAMS.',
        ],
        requiredDocuments: [
          'Application acknowledgement reference',
          'Official BHU fee receipt / challan reference',
          'India Post tracking proof (if dispatched)',
        ],
        feeCheckHint: 'Only pay official re-dispatch fees documented on a BHU notice.',
      },
    },
  },
  {
    id: 'ignou',
    name: 'Indira Gandhi National Open University (IGNOU)',
    shortName: 'IGNOU',
    universityType: 'central',
    universityTypeLabel: 'Central Open University',
    state: 'Delhi',
    district: 'South Delhi',
    departmentNotes:
      'Student Evaluation Division (SED) at Maidan Garhi HQ coordinates degree certificates, convocation dispatches, transcripts, and duplicate certificates with Regional Centres.',
    supportsAffiliatedColleges: false,
    primaryAuthority: 'Student Evaluation Division (SED), IGNOU',
    dispatchModes: ['India Post Speed Post (HQ / Regional Centre)', 'Regional Centre convocation collection', 'DigiLocker (select awards)'],
    officialFeeNote:
      'Fees depend on convocation year, duplicate certificate, official transcript, and domestic/overseas destination. Check ignou.ac.in before paying.',
    officialPaymentChannel: 'Official IGNOU online portal payment or prescribed demand draft per current SED notice.',
    jurisdictionLabel: 'National — HQ New Delhi (central open university — CPGRAMS eligible)',
    lastVerifiedDate: '2026-03-15',
    availability: 'available',
    portalVerificationNote:
      'STALE SOURCE EXAMPLE: Last verified more than 180 days ago. Verify current Regional Centre and SED circulars directly before applying.',
    sources: [
      {
        id: 'ignou_main',
        authority: 'IGNOU Student Evaluation Division',
        jurisdiction: 'National (HQ New Delhi / Regional Centres)',
        title: 'IGNOU Official Portal',
        url: 'https://www.ignou.ac.in/',
        linkScope: 'portal_homepage',
        lastVerifiedDate: '2026-03-15',
        availability: 'available',
      },
    ],
    escalationLadder: [
      {
        level: 1,
        office: 'Assigned IGNOU Regional Centre',
        purpose: 'Verify convocation distribution, address update, or dispatch batch status.',
        url: 'https://www.ignou.ac.in/',
      },
      {
        level: 2,
        office: 'Student Evaluation Division (SED), IGNOU HQ',
        purpose: 'Follow up with programme code, convocation cycle, and official payment reference.',
        url: 'https://www.ignou.ac.in/',
      },
      {
        level: 3,
        office: 'IGNOU Registrar / Grievance Redressal',
        purpose: 'Formal escalation with dated communication log.',
        url: 'https://www.ignou.ac.in/',
      },
      {
        level: 4,
        office: 'UGC e-Samadhaan & CPGRAMS',
        purpose: 'External statutory escalation for central open university grievances.',
        url: 'https://pgportal.gov.in/',
      },
    ],
    serviceGuides: {
      degree_verification: {
        steps: [
          'Check DigiLocker for digitally published IGNOU awards.',
          'Confirm current verification procedure and fee with SED on ignou.ac.in.',
          'Submit official request with degree/provisional copy and official fee proof.',
        ],
        requiredDocuments: [
          'Degree/provisional certificate copy',
          'Grade card copy',
          'Official fee payment proof / DD reference',
        ],
        feeCheckHint: 'Confirm latest dated SED verification fee directly on ignou.ac.in.',
      },
      duplicate_certificate: {
        steps: [
          'Verify current SED rules for duplicate degree/grade card requests and Regional Centre jurisdiction.',
          'Confirm whether an affidavit or loss report is required before filing.',
        ],
        requiredDocuments: [
          'Duplicate certificate application form (latest SED format)',
          'Grade card / provisional copy',
          'Official fee payment proof',
          'Supporting affidavit / loss report (only if required by current SED notice)',
        ],
        feeCheckHint: 'Verify fee amount and payee details on ignou.ac.in before paying.',
      },
      transcript: {
        steps: [
          'Confirm current official transcript form and domestic/international fee schedule on ignou.ac.in.',
          'Prepare grade card copies and exact recipient institution details.',
        ],
        requiredDocuments: [
          'Complete grade card copy',
          'Provisional or degree certificate copy',
          'Recipient institution address details',
          'Official payment proof',
        ],
        feeCheckHint: 'Confirm separate domestic vs overseas fees on ignou.ac.in.',
      },
      dispatch_tracking: {
        steps: [
          'Check whether your Regional Centre holds returned convocation degrees before requesting re-dispatch from HQ.',
          'Verify postal consignment status directly on indiapost.gov.in.',
        ],
        requiredDocuments: [
          'Convocation registration / application reference',
          'Official payment receipt reference',
          'India Post tracking proof (if dispatched)',
        ],
        feeCheckHint: 'Pay re-dispatch fees only via official IGNOU channels.',
      },
    },
  },
  {
    id: 'vtu_status_unavailable_demo',
    name: 'Visvesvaraya Technological University (VTU)',
    shortName: 'VTU',
    universityType: 'state_technical',
    universityTypeLabel: 'State Technical University',
    state: 'Karnataka',
    district: 'Belagavi',
    departmentNotes:
      'Examination section at Jnana Sangama, Belagavi coordinates affiliated engineering colleges across Karnataka.',
    supportsAffiliatedColleges: true,
    primaryAuthority: 'Registrar (Evaluation), Visvesvaraya Technological University',
    dispatchModes: ['Affiliated college distribution', 'India Post Speed Post', 'In-person Belagavi HQ counter'],
    officialFeeNote:
      'Source notice currently marked unavailable in this offline snapshot. Confirm live fees and circulars directly on vtu.ac.in.',
    officialPaymentChannel: 'Official VTU payment portal or authorized bank challan only.',
    jurisdictionLabel: 'Karnataka — Belagavi (state technical university)',
    lastVerifiedDate: '2026-05-01',
    availability: 'unavailable',
    portalVerificationNote:
      'UNAVAILABLE SOURCE EXAMPLE: Automated link verification could not confirm current circular content. Check vtu.ac.in directly before submitting fees or documents.',
    sources: [
      {
        id: 'vtu_main',
        authority: 'Visvesvaraya Technological University',
        jurisdiction: 'Karnataka (Belagavi)',
        title: 'VTU Official Portal (Verification temporarily unavailable in snapshot)',
        url: 'https://vtu.ac.in',
        linkScope: 'portal_homepage',
        lastVerifiedDate: '2026-05-01',
        availability: 'unavailable',
      },
    ],
    escalationLadder: [
      {
        level: 1,
        office: 'Affiliated College Exam Cell / Principal',
        purpose: 'Confirm endorsement, batch collection, and current VTU circular copy.',
        url: 'https://vtu.ac.in',
      },
      {
        level: 2,
        office: 'Registrar (Evaluation), VTU Belagavi',
        purpose: 'Confirm current fee schedule and file formal status inquiry.',
        url: 'https://vtu.ac.in',
      },
      {
        level: 3,
        office: 'VTU SGRC & Ombudsperson / UGC e-Samadhaan',
        purpose: 'External statutory grievance route if unresolved.',
        url: 'https://samadhaan.ugc.ac.in/',
      },
    ],
    serviceGuides: {
      degree_verification: {
        steps: [
          'Because this snapshot marks the live source unavailable, visit vtu.ac.in directly first to confirm the current verification circular.',
          'Keep degree/provisional certificate and marksheet copies ready.',
        ],
        requiredDocuments: [
          'Degree certificate / provisional certificate copy',
          'All semester marks cards (as per current VTU notice)',
          'Official fee receipt (confirm live schedule on vtu.ac.in)',
        ],
        feeCheckHint: 'Source unavailable — verify current verification fee directly on vtu.ac.in.',
      },
      duplicate_certificate: {
        steps: [
          'Visit vtu.ac.in directly to verify the active duplicate degree circular and college forwarding rules.',
        ],
        requiredDocuments: [
          'Latest VTU duplicate application form',
          'Principal forwarding endorsement (if applicable)',
          'Supporting affidavit / police report (only if required by live circular)',
          'Official VTU fee receipt',
        ],
        feeCheckHint: 'Source unavailable — verify live duplicate fee directly on vtu.ac.in.',
      },
      transcript: {
        steps: [
          'Check vtu.ac.in directly for current transcript application steps and sealed-envelope fees.',
        ],
        requiredDocuments: [
          'All semester marks card copies',
          'Degree/provisional certificate copy',
          'Official VTU fee receipt',
        ],
        feeCheckHint: 'Source unavailable — verify live transcript fee directly on vtu.ac.in.',
      },
      dispatch_tracking: {
        steps: [
          'Confirm batch handover with your affiliated college and verify live postal tracking on indiapost.gov.in.',
        ],
        requiredDocuments: [
          'Application acknowledgement reference',
          'Official fee receipt reference',
          'India Post tracking ID (if dispatched)',
        ],
        feeCheckHint: 'Source unavailable — verify re-dispatch fee directly on vtu.ac.in.',
      },
    },
  },
]);

/**
 * Privacy-safe fictional sample records demonstrating the dispatch & request tracker.
 * Clearly flagged as invented examples containing zero real student PII.
 */
export const SAMPLE_TRACKER_CASES = Object.freeze([
  {
    id: 'sample-sppu-transcript',
    isSample: true,
    label: 'Example: Transcript sealed envelope (fictional)',
    universityId: 'sppu',
    serviceType: 'transcript',
    applicantChannel: 'affiliated_college',
    departmentOrCollege: 'Sample Affiliated Engineering College (Pune)',
    applicationRef: 'DEMO-TR-2026-014',
    applicationDate: '2026-11-12',
    feeReceiptRef: 'DEMO-RCPT-8801',
    dispatchMode: 'India Post Speed Post',
    trackingRef: 'DEMO-POST-102',
    status: 'dispatched_in_transit',
    notes: 'Fictional sample entry. Check actual Speed Post status directly on indiapost.gov.in.',
    lastUpdated: '2026-12-20',
  },
  {
    id: 'sample-du-duplicate',
    isSample: true,
    label: 'Example: Duplicate degree request (fictional)',
    universityId: 'delhi_university',
    serviceType: 'duplicate_certificate',
    applicantChannel: 'affiliated_college',
    departmentOrCollege: 'Sample Constituent College (Delhi)',
    applicationRef: 'DEMO-DD-2026-029',
    applicationDate: '2026-10-08',
    feeReceiptRef: 'DEMO-RCPT-5412',
    dispatchMode: 'Constituent college collection',
    trackingRef: '',
    status: 'submitted_pending',
    notes: 'Fictional sample entry showing follow-up readiness when no response is received.',
    lastUpdated: '2026-12-18',
  },
  {
    id: 'sample-ignou-returned',
    isSample: true,
    label: 'Example: Returned convocation parcel (fictional)',
    universityId: 'ignou',
    serviceType: 'dispatch_tracking',
    applicantChannel: 'university_department',
    departmentOrCollege: 'Sample Regional Centre',
    applicationRef: 'DEMO-CONV-2026-003',
    applicationDate: '2026-09-14',
    feeReceiptRef: 'DEMO-RCPT-3190',
    dispatchMode: 'India Post Speed Post (HQ / Regional Centre)',
    trackingRef: 'DEMO-POST-991',
    status: 'returned_undelivered',
    notes: 'Fictional sample entry illustrating stale-source verification before paying any re-dispatch fee.',
    lastUpdated: '2026-12-10',
  },
]);
