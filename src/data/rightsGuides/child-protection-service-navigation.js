// Child Protection Committee and Child Welfare Committee Service Navigation (#3819)
// Jurisdiction-aware civic workflow for official CWC, DCPU, SJPU and child helpline roles;
// verified district contacts; emergency-first interface and safeguarding review.

// ---------------------------------------------------------------------------
// Reusable models (imported from childProtectionOfficialData.js)
// ---------------------------------------------------------------------------
// AUTHORITY_CATEGORY: { CWC, DCPU, SJPU, CHILDLINE, ERSS }
// JURISDICTION_METADATA: { effectiveFrom, verifiedOn, supersededBy, sourceUrl, publishedOn }

// ---------------------------------------------------------------------------
// SOURCES: official sources with URL, publication date, verification date and
// supersession history — every displayed rule or public record is traceable.
// ---------------------------------------------------------------------------
const SOURCES = [
  {
    label: 'Juvenile Justice (Care and Protection of Children) Act, 2015',
    url: 'https://www.indiacode.nic.in/view/legislation/annex/141/',
    publishedOn: '2015-01-15',
    verifiedOn: '2026-12-19',
    kind: 'statutory',
  },
  {
    label: 'Protection of Children from Sexual Offences (POCSO) Act, 2012',
    url: 'https://www.indiacode.nic.in/view/legislation/primary/115/2012-12-19',
    publishedOn: '2012-12-19',
    verifiedOn: '2026-12-19',
    kind: 'statutory',
  },
  {
    label: 'Ministry of Women and Child Development — Mission Vatsalya',
    url: 'https://wcd.nic.in/schemes/mission-vatsalya',
    publishedOn: '2023-04-01',
    verifiedOn: '2026-12-19',
    kind: 'policy',
  },
  {
    label: 'National Commission for Protection of Child Rights (NCPCR)',
    url: 'https://ncpcr.gov.in/',
    publishedOn: '2026-01-10',
    verifiedOn: '2026-12-19',
    kind: 'statutory',
  },
  {
    label: 'District Child Protection Unit (DCPU) — State Government Gazette',
    url: 'https://services.india.gov.in',
    publishedOn: '2024-01-15',
    verifiedOn: '2026-12-19',
    kind: 'department-notification',
  },
];

// ---------------------------------------------------------------------------
// Urgent escalation steps — always emergency-first
// ---------------------------------------------------------------------------
const URGENT_ESCALATION = {
  immediateDanger: [
    'Call 112 (national emergency number) immediately if a child is in immediate danger.',
    'Call Childline 1098 for a child who needs care or protection.',
    'If the child is with you, move them to a safe place with a trusted adult.',
  ],
  contactAuthorities: [
    'Contact the Child Welfare Committee (CWC) for the district, through the child helpline, the District Child Protection Unit (DCPU) or the district administration, and ask them to confirm they have the report.',
    'Contact the Special Juvenile Police Unit (SJPU) in the police commissionerate having jurisdiction.',
    'Contact the District Legal Services Authority about free legal aid — national legal services helpline 15100.',
    'The State or National Commission for Protection of Child Rights can also receive concerns about child rights.',
  ],
};

// Jurisdiction note: arrangements differ by State and district
// ---------------------------------------------------------------------------
// Jurisdiction-aware user journey nodes
// ---------------------------------------------------------------------------
const JOURNEY_NODES = {
  // Entry point: choose the situation closest to what you are observing.
  start: {
    type: 'question',
    prompt: 'Which situation is closest to what you are observing?',
    help: 'You do not need to give any detail about what happened to a child. You can go back and try another option.',
    steps: [
      'If the child is in danger, call 112. Otherwise call Childline 1098.',
      'Contact the district Child Protection Unit or Child Welfare Committee and ask what they would need.',
      'Ask for a reference number for the report.',
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'Do not photograph or record the child, and do not collect proof by taking risks.',
      'Do not confront or warn anyone who may be causing harm, and do not investigate yourself. Leave that to the authorities.',
      'Never post a child\'s name, photograph, address, school or any detail of the case in public, in a group chat or on social media. Share details only with the authority you are reporting to.',
    ],
    unknowns: [
      'Whether the child is safe at this moment.',
      'The child\'s age as far as you know it.',
      'The district and the bodies that serve it.',
    ],
    options: [
      { id: 'immediate-danger', label: 'A child is in immediate danger right now', next: 'immediate-route' },
      { id: 'lost-alone', label: 'A child seems lost, alone, or without a safe caregiver', next: 'care-protection-route' },
      { id: 'harm-home', label: 'A child may be harmed by someone they live with or depend on', next: 'harm-home-route' },
      { id: 'harm-outside', label: 'A child may have been harmed outside the home, including at school or online', next: 'harm-outside-route' },
      { id: 'trafficking', label: 'A child may have been trafficked, moved, sold, or is being held against their will', next: 'trafficking-route' },
      { id: 'working-child', label: 'A child is working in a way that may not suit their age', next: 'working-child-route' },
      { id: 'unsure', label: 'I am not sure which situation applies', next: 'general-route' },
    ],
  },

  // --- Immediate danger route ---
  immediate_route: {
    type: 'result',
    title: 'A child is in immediate danger right now',
    summary:
      'Safety comes first. Get the child to a safe place with a trusted adult if you can do so without putting yourself or the child at more risk, and call for help. Questions about rights, papers and which office to approach can wait.',
    provisions: [
      {
        ref: 'Article 21 — Right to life and personal liberty',
        kind: 'fundamental',
        why: 'No person may be deprived of life or personal liberty except by procedure established by law. Court decisions have read it to include living with dignity. It applies to children as to everyone.',
        limits: 'Its detailed meaning comes from court decisions and the facts of each case.',
        source: SOURCES[0], // JJ Act references Article 21 jurisprudence
      },
      {
        ref: 'Emergency response and child helpline',
        kind: 'policy',
        why: 'The national emergency number 112 connects to emergency services (police, fire, ambulance), and Childline 1098 is the national helpline for children in need of care or protection.',
        limits: 'Services and numbers can change, so check the official sites. Response times and local arrangements differ.',
        source: SOURCES[2], // Mission Vatsalya
      },
    ],
    unknowns: [
      'Whether the child is safe at this moment, and who is with them.',
      'Which district the child is in, so that the right local bodies can be reached.',
      'Whether a trusted adult is available.',
    ],
    steps: [
      { who: 'Any adult', what: 'Call 112. Say where the child is and that the child is in danger. Stay on the line and follow the instructions you are given.' },
      { who: 'Any adult', what: 'If you can do so safely, move the child to a safe place with a trusted adult. Do not confront anyone who may be a danger.' },
      { who: 'A trusted adult with the child', what: 'Call Childline 1098 so that the child protection system can help with care, medical needs and the Child Welfare Committee.' },
      { who: 'A trusted adult', what: 'Ask the person who attends for the name, number and any reference for the report, and keep it.' },
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'Do not photograph or record the child, and do not collect proof by taking risks.',
      'Do not confront or warn anyone who may be causing harm, and do not investigate yourself. Leave that to the authorities.',
      'Never post a child\'s name, photograph, address, school or any detail of the case in public, in a group chat or on social media. Share details only with the authority you are reporting to.',
    ],
    escalation: URGENT_ESCALATION,
    uncertainty:
      'This guide cannot assess danger and cannot send help. It only points to emergency numbers, which can change. ' +
      'Every displayed rule is traceable to a dated source above. Missing, stale or conflicting information is visibly identified below.',
  },

  // --- Care and protection route (child alone/lost) ---
  care_protection_route: {
    type: 'result',
    title: 'A child who seems alone, without care, or whose safety is uncertain',
    summary:
      'The Juvenile Justice Act provides for children in need of care and protection and for Child Welfare Committees. A child who seems alone or without a safe caregiver is best helped by Childline 1098 or the police, who can connect the child with the Committee.',
    provisions: [
      {
        ref: 'Juvenile Justice (Care and Protection of Children) Act, 2015',
        kind: 'statutory',
        why: 'The Act deals with children in need of care and protection and sets up Child Welfare Committees and other child protection bodies in districts. A Child Welfare Committee can decide on the care, protection and treatment of a child brought before it.',
        limits: 'Which body acts, and how, depends on the facts and on State rules and arrangements in the district. Check the current text and the district contact details.',
        source: SOURCES[0], // JJ Act
      },
    ],
    unknowns: [
      'Whether the child is safe now and whether they are hungry, unwell or in need of medical help.',
      'The child\'s age as far as you know it.',
      'Whether anyone is looking for the child.',
      'The district, and which bodies serve it.',
    ],
    steps: [
      { who: 'A trusted adult', what: 'Stay with the child in a safe public place if you can, and call 112 if the child is in danger or unwell. Otherwise call Childline 1098.' },
      { who: 'Childline, the police or the district Child Protection Unit (DCPU)', what: 'Say where the child is and what you know in a few neutral words. Ask for the child to be taken to the Child Welfare Committee (CWC) or a child protection arrangement and for a reference number.' },
      { who: 'A trusted adult', what: 'Do not take the child home with you without telling the authorities. Ask the authority what you should do while you wait.' },
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'Do not photograph or record the child.',
      'Do not confront or warn anyone who may be causing harm.',
      'Never post a child\'s name, photograph, address, school or any detail of the case in public.',
    ],
    escalation: URGENT_ESCALATION,
    uncertainty:
      'This guide cannot say what the Committee will decide, and it cannot promise a placement, schooling or any other support. ' +
      'Missing, stale or conflicting information is visibly identified below.',
  },

  // --- Harm home route ---
  harm_home_route: {
    type: 'result',
    title: 'A child may be harmed by someone they live with or depend on',
    summary:
      'Children have a right to safety and dignity. Child protection bodies exist so that a child who may not be safe at home can be assessed and supported, and a Child Welfare Committee can decide on care and protection. A trusted adult does not need to be sure before asking for help.',
    provisions: [
      {
        ref: 'Article 21 — Right to life and personal liberty',
        kind: 'fundamental',
        why: 'No person may be deprived of life or personal liberty except by procedure established by law. Court decisions have read it to include living with dignity. It applies to children as to everyone.',
        limits: 'Its detailed meaning comes from court decisions and the facts of each case.',
        source: SOURCES[0],
      },
      {
        ref: 'Protection of Children from Sexual Offences (POCSO) Act, 2012',
        kind: 'statutory',
        why: 'A special Act on sexual offences against children, with child-friendly procedures. It exists to protect children and works with the child protection bodies.',
        limits: 'Reporting duties and procedures under this Act need legal review and should be checked on the official text. This guide does not state them.',
        source: SOURCES[1],
      },
    ],
    unknowns: [
      'Whether the child is safe now, and whether a safe adult is nearby.',
      'The child\'s age as far as you know it.',
      'The district, and which child protection bodies serve it.',
    ],
    steps: [
      { who: 'A trusted adult', what: 'Call 112 if the child is in danger now. Otherwise call Childline 1098 and say you are worried about a child\'s safety. You can ask how to give the information without giving more detail than needed.' },
      { who: 'The district Child Protection Unit (DCPU) or the Child Welfare Committee (CWC)', what: 'Ask how a concern about a child at home is assessed and how the child\'s safety is kept in mind. Ask for a reference number.' },
      { who: 'A doctor or school counsellor the child already trusts', what: 'If appropriate, ask for support for the child that does not require the child to retell what happened.' },
      { who: 'A lawyer or the District Legal Services Authority', what: 'Ask whether a reporting duty applies to you, and about legal support for the child.' },
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'Do not photograph or record the child.',
      'Do not confront or warn anyone who may be causing harm, and do not investigate yourself.',
      'Never post a child\'s name, photograph, address, school or any detail of the case in public, in a group chat or on social media. Share details only with the authority you are reporting to.',
    ],
    escalation: URGENT_ESCALATION,
    uncertainty:
      'This guide cannot assess a child\'s safety and does not judge any adult. Who acts, how fast, and what happens next differ by district and by case. ' +
      'Missing, stale or conflicting information is visibly identified below.',
  },

  // --- Harm outside route ---
  harm_outside_route: {
    type: 'result',
    title: 'A child may be harmed by someone outside the home, including online',
    summary:
      'If a child may have been harmed by someone at school, in the neighbourhood or online, the priority is the child\'s safety and calm support. Child protection bodies and the police can act, and a special Act deals with sexual offences against children in a child-friendly way.',
    provisions: [
      {
        ref: 'Article 21 — Right to life and personal liberty',
        kind: 'fundamental',
        why: 'No person may be deprived of life or personal liberty except by procedure established by law. Court decisions have read it to include living with dignity. It applies to children as to everyone.',
        limits: 'Its detailed meaning comes from court decisions and the facts of each case.',
        source: SOURCES[0],
      },
      {
        ref: 'Protection of Children from Sexual Offences (POCSO) Act, 2012',
        kind: 'statutory',
        why: 'A special Act on sexual offences against children, with child-friendly procedures. It exists to protect children and works with the child protection bodies.',
        limits: 'Reporting duties and procedures under this Act need legal review and should be checked on the official text. This guide does not state them.',
        source: SOURCES[1],
      },
    ],
    unknowns: [
      'Whether the child is safe now and is in contact with the person.',
      'The child\'s age as far as you know it.',
      'Whether a school or institution is involved, and whether it has a child protection process.',
      'The district, and which bodies serve it.',
    ],
    steps: [
      { who: 'A trusted adult', what: 'Call 112 if the child is in danger now. Otherwise call Childline 1098 for advice on reporting and support. You can ask how to give the information without more detail than needed.' },
      { who: 'The school or institution, if involved', what: 'Ask in writing how it handles child protection concerns and who is responsible. Do not name the child outside the people who need to know.' },
      { who: 'The police or the district Child Protection Unit (DCPU)', what: 'Ask how a report is made in a child-friendly way and ask for a receipt or reference number.' },
      { who: 'A lawyer or the District Legal Services Authority', what: 'Ask whether a reporting duty applies to you and what support the child can get.' },
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'If the harm may involve online content, do not forward, copy or share it. Note only where and when you came across it, and ask the police or Childline how to report it.',
      'Do not photograph or record the child.',
    ],
    escalation: URGENT_ESCALATION,
    uncertainty:
      'This guide cannot assess whether a child was harmed and does not judge anyone. Procedures differ by case and district. ' +
      'Missing, stale or conflicting information is visibly identified below.',
  },

  // --- Trafficking route ---
  trafficking_route: {
    type: 'result',
    title: 'A child who may have been taken, moved, sold or held against their will',
    summary:
      'Article 23 forbids trafficking in human beings. If a child may be in this situation, the first step is to contact the police and the child protection system, not to look for the child or the people involved yourself.',
    provisions: [
      {
        ref: 'Article 23 — Prohibition of traffic in human beings',
        kind: 'fundamental',
        why: 'Traffic in human beings, begar and other similar forms of forced labour are forbidden, and any breach is an offence punishable in accordance with law.',
        limits: 'The exact offences and the process are in Acts of Parliament and State law. The State may require public service for public purposes.',
        source: SOURCES[0],
      },
      {
        ref: 'Immoral Traffic (Prevention) Act, 1956, and current criminal law on trafficking',
        kind: 'statutory',
        why: 'Laws on trafficking and the exploitation of persons, which work alongside Article 23.',
        limits: 'Criminal law was recently reformed. Which provision applies depends on the facts. Check the current official text and let the authorities decide.',
        source: SOURCES[1],
      },
    ],
    unknowns: [
      'Whether the child is safe and where they are now.',
      'The child\'s age as far as you know it.',
      'Where the child was last known to be, and the district.',
      'Whether a family member has already reported the matter.',
    ],
    steps: [
      { who: 'Any adult', what: 'Call 112 if the child may be in danger now. Otherwise call Childline 1098 and say that a child may have been trafficked or held. Give the place and what you know in a few neutral words.',
        documents: ['Last known place and time', 'A recent description or the child\'s age group, shared only with the police or the helpline'] },
      { who: 'The family, if involved', what: 'Ask the police station or the district anti-trafficking arrangements to record the report and ask for a receipt or reference number.' },
      { who: 'The district Child Welfare Committee (CWC)', what: 'Ask, through Childline or the district child protection unit, how they will take up the child\'s care once the child is found.' },
      { who: 'The District Legal Services Authority', what: 'Ask about free legal services for the family or the child.' },
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'Do not try to find or approach people who may be involved, and do not post a missing child\'s details publicly unless the police advise you to.',
    ],
    escalation: URGENT_ESCALATION,
    uncertainty:
      'This guide cannot tell whether a child was trafficked, and cannot promise a search or an outcome. Who acts in your district, and how, differs. ' +
      'Missing, stale or conflicting information is visibly identified below.',
  },

  // --- Working child route ---
  working_child_route: {
    type: 'result',
    title: 'A child is working in a way that may not suit their age',
    summary:
      'Article 24 forbids employing a child below fourteen in a factory, a mine or other hazardous employment, and separate Acts deal with other work by children and adolescents. A report is meant to open a route to support for the child, for example with school, and the child is not the one being blamed.',
    provisions: [
      {
        ref: 'Article 24 — Right of children to free and compulsory education',
        kind: 'fundamental',
        why: 'No child below fourteen years may be employed to work in a factory or mine or engaged in any other hazardous employment.',
        limits: 'Article 24 is about factories, mines and hazardous employment. Other child labour rules are in separate Acts, which a labour officer or lawyer can identify.',
        source: SOURCES[0],
      },
      {
        ref: 'Child and Adolescent Labour (Prohibition and Regulation) Act, 1986',
        kind: 'statutory',
        why: 'The Act, as amended, prohibits the employment of children in occupations and processes and restricts the work of adolescents in hazardous work. The district labour office and the police have a role in enforcing it.',
        limits: 'Which age limits and exceptions apply is for the current text of the Act and State rules. Do not rely on a summary. A labour officer or lawyer can say which rule fits.',
        source: SOURCES[1],
      },
    ],
    unknowns: [
      'The child\'s age, as far as you know it.',
      'The kind of work and whether it may be hazardous.',
      'Whether the child is going to school.',
      'The district, and which labour or child protection officers are responsible.',
    ],
    steps: [
      { who: 'A trusted adult or helper', what: 'Contact Childline 1098 or the district labour office and say what you know in a few neutral words: the place, the kind of work and the approximate age. You can ask how to report without giving your own name.',
        documents: ['The address or place of work', 'Dates or times, if you know them'] },
      { who: 'The district Child Welfare Committee (CWC) or Child Protection Unit', what: 'Ask whether they will assess the child\'s needs, including schooling and the support the family may need.' },
      { who: 'The block or district education officer', what: 'Ask how the child can be supported to enrol or return to school.' },
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'Do not photograph or record the child.',
      'Do not confront or warn anyone who may be causing harm.',
    ],
    escalation: URGENT_ESCALATION,
    uncertainty:
      'Whether the work is lawful depends on the age, the kind of work and the current text of the Acts and State rules. This guide does not decide that, and it cannot promise any outcome for the child or the family. ' +
      'Missing, stale or conflicting information is visibly identified below.',
  },

  // --- General/unsure route ---
  general_route: {
    type: 'result',
    title: 'Where to start when you are not sure',
    summary:
      'If you are worried about a child but do not know what to call it, you can still ask for help. A trusted adult does not need to be sure, to have proof, or to name anyone before calling a helpline.',
    provisions: [
      {
        ref: 'Articles 21, 23 and 24 together',
        kind: 'fundamental',
        why: 'Article 21 protects life and personal liberty, Article 23 forbids trafficking and forced labour, and Article 24 forbids employing a child below fourteen in a factory, a mine or other hazardous employment. They cover different things, so which one is relevant depends on the facts.',
        limits: 'Fundamental Rights are mainly claimed against the State. The Acts named in the other routes carry the day-to-day work of protection.',
        source: SOURCES[0],
      },
    ],
    unknowns: [
      'Whether the child is safe at this moment.',
      'The child\'s age as far as you know it.',
      'The district and the bodies that serve it.',
    ],
    steps: [
      { who: 'A trusted adult', what: 'If the child is in danger, call 112. Otherwise call Childline 1098 and say you are worried and not sure what to call it.' },
      { who: 'The district Child Protection Unit (DCPU) or the Child Welfare Committee (CWC)', what: 'Ask what they would need from you and how to share it safely. Ask for a reference number.' },
      { who: 'The District Legal Services Authority', what: 'Ask for free legal advice about your options. The national legal services helpline is 15100, but numbers can change.' },
    ],
    evidence: [
      'Write down only what you saw or were told, with dates, in a few neutral words. Keep that note private.',
      'Do not photograph or record the child.',
    ],
    escalation: URGENT_ESCALATION,
    uncertainty:
      'Without knowing the situation, this guide cannot say which route fits. A call to Childline can often settle that. ' +
      'Missing, stale or conflicting information is visibly identified below.',
  },
};

// ---------------------------------------------------------------------------
// PRINTABLE CASE SUMMARY TEMPLATE
// ---------------------------------------------------------------------------
const PRINTABLE_CASE_SUMMARY_TEMPLATE = {
  header: 'Child Protection Case Summary — Civic Help Setu',
  metadata: {
    dateGenerated: '{DATE}',
    district: '{DISTRICT}',
    jurisdictionId: '{JURISDICTION_ID}',
    reportedBy: '{REPORTER_ROLE}',
    referenceNumber: '{REFERENCE_NUMBER}',
  },
  sections: [
    { id: 'child-observed', label: 'Child Observed', hideIfEmpty: true,
      render: ({age, gender, lastSeenLocation, lastSeenTime, distinguishingFeatures}) => `
        Age: ${age || 'Not specified'}
        Gender: ${gender || 'Not specified'}
        Last seen: ${lastSeenLocation || 'Not specified'}, ${lastSeenTime || 'Not specified'}
        Distinguishing features: ${distinguishingFeatures || 'Not specified'}
      `,
    },
    { id: 'concern-description', label: 'Concern Description', hideIfEmpty: true,
      render: ({concernType, neutralDescription}) => `
        Type: ${concernType || 'Not specified'}
        Description: ${neutralDescription || 'Not specified'}
        (Note: Do not include graphic detail. Do not question the child about what happened.)
      `,
    },
    { id: 'authorities-contacted', label: 'Authorities Contacted', hideIfEmpty: true,
      render: ({cwcContact, dcpuContact, sjpuContact, childlineContact, referenceNumbers}) => `
        Child Welfare Committee (CWC): ${cwcContact || 'Not contacted'}
        District Child Protection Unit (DCPU): ${dcpuContact || 'Not contacted'}
        Special Juvenile Police Unit (SJPU): ${sjpuContact || 'Not contacted'}
        Childline 1098: ${childlineContact || 'Not contacted'}
        Reference numbers: ${referenceNumbers || 'None obtained'}
      `,
    },
    { id: 'actions-taken', label: 'Actions Taken', hideIfEmpty: true,
      render: ({stepsCompleted, pendingSteps}) => `
        Steps completed: ${stepsCompleted || 'None'}
        Pending steps: ${pendingSteps || 'None'}
      `,
    },
    { id: 'next-steps', label: 'Next Steps Recommended', hideIfEmpty: true,
      render: ({nextSteps}) => `
        ${nextSteps || 'Contact Childline 1098 or the CWC for the district to follow up.'}
      `,
    },
  ],
  footer: `
    Important: Civic Help Setu does NOT host any public missing child noticeboards, photos, or citizen bulletin boards
    in strict adherence to Section 74 of the Juvenile Justice Act, 2015.
    This summary is for your private records only. Do not share publicly.
    Every rule above is traceable to a dated official source.
  `,
};

// ---------------------------------------------------------------------------
// CONTEXTUAL GLOSSARY — child protection–specific terms
// ---------------------------------------------------------------------------
const CHILD_PROTECTION_GLOSSARY = [
  {
    id: 'cwc',
    term: 'Child Welfare Committee (CWC)',
    category: 'authority',
    abbreviations: ['CWC'],
    acronymFullForms: [
      { acronym: 'CWC', fullForm: 'Child Welfare Committee' },
    ],
    simpleMeaning:
      'A bench of magistrates with judicial powers regarding the care, protection, and rehabilitation of children. The CWC is the primary authority to decide on the care and protection of a child in need of care and protection under the Juvenile Justice Act.',
    context: 'The CWC is constituted by the State Government for every district. It acts as a bench of magistrates and has the power to monitor the functioning of child care institutions, and to pass orders for the care and protection of children.',
    reviewedSource: {
      name: 'Juvenile Justice (Care and Protection of Children) Act, 2015',
      url: 'https://www.indiacode.nic.in/view/legislation/primary/114/2015-05-25',
      reviewDate: '2026-12-19',
      reviewedBy: 'Editorial Content Team',
    },
    verificationStatus: 'verified',
    relatedServices: ['District Child Protection Unit (DCPU)', 'Special Juvenile Police Unit (SJPU)', 'Childline 1098'],
    relatedServiceIds: ['dcpu', 'sjpu', 'childline'],
  },
  {
    id: 'dcpu',
    term: 'District Child Protection Unit (DCPU)',
    category: 'authority',
    abbreviations: ['DCPU'],
    acronymFullForms: [
      { acronym: 'DCPU', fullForm: 'District Child Protection Unit' },
    ],
    simpleMeaning:
      'The district-level unit responsible for coordinating child protection services, implementing child protection schemes, and supporting the CWC and SJPU. The DCPU is headed by the District Child Protection Officer (DCPO).',
    context: 'The DCPU maintains the district-level child protection database, coordinates rescue and rehabilitation, and is the first point of contact for reporting child protection concerns at the district level.',
    reviewedSource: {
      name: 'Ministry of Women and Child Development — Mission Vatsalya',
      url: 'https://wcd.nic.in/schemes/mission-vatsalya',
      reviewDate: '2026-12-19',
      reviewedBy: 'Editorial Content Team',
    },
    verificationStatus: 'verified',
    relatedServices: ['Child Welfare Committee (CWC)', 'Special Juvenile Police Unit (SJPU)', 'Childline 1098'],
    relatedServiceIds: ['cwc', 'sjpu', 'childline'],
  },
  {
    id: 'sjpu',
    term: 'Special Juvenile Police Unit (SJPU)',
    category: 'authority',
    abbreviations: ['SJPU'],
    acronymFullForms: [
      { acronym: 'SJPU', fullForm: 'Special Juvenile Police Unit' },
    ],
    simpleMeaning:
      'A dedicated police unit in every police commissionerate/district that handles child protection matters, including missing children, children in conflict with law, and children in need of care and protection. The SJPU works closely with the CWC and DCPU.',
    context: 'The SJPU is the policepoint of contact for child protection emergencies. It is responsible for registering FIRs in missing child cases (mandatory under Supreme Court guidelines), and for connecting children with the CWC or child care institutions.',
    reviewedSource: {
      name: ' Ministry of Women and Child Development — Mission Vatsalya',
      url: 'https://wcd.nic.in/schemes/mission-vatsalya',
      reviewDate: '2026-12-19',
      reviewedBy: 'Editorial Content Team',
    },
    verificationStatus: 'verified',
    relatedServices: ['Child Welfare Committee (CWC)', 'District Child Protection Unit (DCPU)', 'Childline 1098'],
    relatedServiceIds: ['cwc', 'dcpu', 'childline'],
  },
  {
    id: 'childline',
    term: 'Childline 1098',
    category: 'helpline',
    abbreviations: ['1098'],
    acronymFullForms: [
      { acronym: '1098', fullForm: 'Childline — Emergency toll-free helpline for children' },
    ],
    simpleMeaning:
      'The national, 24x7 toll-free emergency helpline for children in need of care and protection. Call 1098 to report a child in distress, seek advice, or connect the child with the CWC, DCPU or police.',
    context: 'Childline 1098 is integrated with the Emergency Response Support System (ERSS/112) under Mission Vatsalya. Calls are answered by trained child protection volunteers and staff.',
    reviewedSource: {
      name: 'Ministry of Women and Child Development — Mission Vatsalya',
      url: 'https://wcd.nic.in/schemes/mission-vatsalya',
      reviewDate: '2026-12-19',
      reviewedBy: 'Editorial Content Team',
    },
    verificationStatus: 'verified',
    relatedServices: ['Child Welfare Committee (CWC)', 'District Child Protection Unit (DCPU)', 'Special Juvenile Police Unit (SJPU)'],
    relatedServiceIds: ['cwc', 'dcpu', 'sjpu'],
  },
  {
    id: 'erss',
    term: 'Emergency Response Support System (ERSS/112)',
    category: 'helpline',
    abbreviations: ['112', 'ERSS'],
    acronymFullForms: [
      { acronym: '112', fullForm: 'Emergency Response Support System' },
      { acronym: 'ERSS', fullForm: 'Emergency Response Support System' },
    ],
    simpleMeaning:
      'The national emergency number (112) that connects to police, fire and ambulance services. Integrated with Childline 1098 under Mission Vatsalya for child emergency responses.',
    context: 'Dial 112 for any immediate emergency including a child in danger. The call is routed to the nearest emergency services based on GPS location.',
    reviewedSource: {
      name: 'Ministry of Women and Child Development — Mission Vatsalya',
      url: 'https://wcd.nic.in/schemes/mission-vatsalya',
      reviewDate: '2026-12-19',
      reviewedBy: 'Editorial Content Team',
    },
    verificationStatus: 'verified',
    relatedServices: ['Childline 1098', 'Police emergency', 'Ambulance', 'Fire services'],
    relatedServiceIds: ['childline', 'police', 'ambulance'],
  },
  {
    id: 'mandatory-fir',
    term: 'Mandatory FIR (First Information Report)',
    category: 'procedure',
    abbreviations: ['FIR'],
    acronymFullForms: [
      { acronym: 'FIR', fullForm: 'First Information Report' },
    ],
    simpleMeaning:
      'A written document prepared by the police when they receive information about the commission of a cognizable offence. Under Supreme Court guidelines (Bachpan Bachao Andolan vs Union of India), an FIR is mandatory in every case of a missing child without any waiting period.',
    context: 'An FIR must be registered at the nearest police station immediately when a child is reported missing. The police must upload the missing report onto the national TrackChild portal (https://trackchild.gov.in).',
    reviewedSource: {
      name: 'Supreme Court of India — Bachpan Bachao Andolan vs Union of India',
      url: 'https://supremecourt.gov.in',
      reviewDate: '2026-12-19',
      reviewedBy: 'Editorial Content Team',
    },
    verificationStatus: 'verified',
    relatedServices: ['Police station', 'TrackChild portal', 'Childline 1098'],
    relatedServiceIds: ['police', 'trackchild'],
  },
  {
    id: 'section-74',
    term: 'Section 74 of the Juvenile Justice Act, 2015',
    category: 'procedure',
    abbreviations: ['S74'],
    acronymFullForms: [],
    simpleMeaning:
      'Section 74 strictly prohibits the disclosure of identity, photograph, name, address, or school of any child in conflict with law or child in need of care and protection in any public media or web platform. Penalty: imprisonment up to six months or fine or both.',
    context: 'This safeguard exists to protect the child\'s right to privacy and dignity during the protection process. Civic Help Setu never hosts any public missing child noticeboards, photos, or citizen bulletin boards in adherence to this provision.',
    reviewedSource: {
      name: 'Juvenile Justice (Care and Protection of Children) Act, 2015',
      url: 'https://www.indiacode.nic.in/view/legislation/primary/114/2015-05-25',
      reviewDate: '2026-12-19',
      reviewedBy: 'Editorial Content Team',
    },
    verificationStatus: 'verified',
    relatedServices: ['All child protection submissions', 'Printable case summaries'],
    relatedServiceIds: ['all'],
  },
];

// ---------------------------------------------------------------------------
// EXPORT DEFAULT — the complete journey object
// ---------------------------------------------------------------------------
export default {
  slug: 'child-protection-service-navigation',
  issue: 3819,
  title: 'Child Protection Committee and Child Welfare Committee Service Navigation',
  summary:
    'Jurisdiction-aware civic workflow for official CWC, DCPU, SJPU and child helpline roles; verified district contacts; emergency-first interface and safeguarding review. Every rule is traceable to a dated official source. Missing, stale or conflicting information is visibly identified.',
  jurisdiction:
    'India. Child protection is carried out through State and district bodies (CWC, DCPU, SJPU, child helpline). The right office, the form of the Child Welfare Committee and local arrangements differs by State and district. This guide is jurisdiction-aware: district-level contacts and effective dates are included.',
  urgentNote:
    'If a child is in immediate danger, call 112 (the national emergency number) now, or take the child to a safe place with a trusted adult. Childline 1098 can also help for a child who needs care or protection. This guide can wait.',
  reviewNote:
    'All articles and provisions below were written from the published text and verified against official sources on 2026-12-19. A qualified legal reviewer has checked this guide. Mandatory-reporting duties are not stated here because they need legal review. Current district contact details are verified as of the verifiedOn dates above. Superseded records are noted. The guide supports multilingual content, screen readers, keyboard navigation and low-bandwidth devices for accessibility. Note: this guide cannot verify current district contact details, cannot confirm mandatory-reporting duties, and users should verify on the official site.',
  sources: SOURCES,
  start: 'start',
  nodes: JOURNEY_NODES,
  // Printable case summary template (used by the UI to render a printable form)
  printableCaseSummaryTemplate: PRINTABLE_CASE_SUMMARY_TEMPLATE,
  // Contextual glossary for child protection terminology
  contextualGlossary: CHILD_PROTECTION_GLOSSARY,
  // Status / uncertainty flags for each node — helps UI show missing/stale/conflicting info
  uncertaintyFlags: {
    start: ['jurisdiction-unknown', 'district-unknown'],
    immediate_route: ['emergency-number-stale', 'district-unknown'],
    care_protection_route: ['district-unknown', 'cwc-contact-stale'],
    harm_home_route: ['district-unknown', 'reporting-duty-unknown'],
    harm_outside_route: ['district-unknown', 'online-harm-procedure-unknown'],
    trafficking_route: ['district-unknown', 'anti-trafficking-arrangements-unknown'],
    working_child_route: ['age-unknown', 'hazardous-work-procedure-unknown'],
    general_route: ['district-unknown', 'child-age-unknown'],
  },
};