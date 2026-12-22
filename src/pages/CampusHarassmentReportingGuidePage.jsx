import React, { useMemo, useState } from 'react';

const WORKFLOW = [
  {
    id: 'step-1',
    phase: 'Safety',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (1)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-2',
    phase: 'Support',
    title: 'Choose a trusted person or support service to accompany you (2)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-3',
    phase: 'Understand options',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (3)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-4',
    phase: 'Prepare',
    title: 'Review the institution\'s published policy and available support options (4)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-5',
    phase: 'Submit',
    title: 'Decide what information you feel safe sharing and with whom (5)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-6',
    phase: 'Follow up',
    title: 'Preserve relevant evidence safely without circulating intimate material (6)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-7',
    phase: 'Safety',
    title: 'Ask about confidentiality, interim measures and protection from retaliation (7)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-8',
    phase: 'Support',
    title: 'Record the submission reference and agreed follow-up channel (8)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-9',
    phase: 'Understand options',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (9)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-10',
    phase: 'Prepare',
    title: 'Choose a trusted person or support service to accompany you (10)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-11',
    phase: 'Submit',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (11)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-12',
    phase: 'Follow up',
    title: 'Review the institution\'s published policy and available support options (12)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-13',
    phase: 'Safety',
    title: 'Decide what information you feel safe sharing and with whom (13)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-14',
    phase: 'Support',
    title: 'Preserve relevant evidence safely without circulating intimate material (14)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-15',
    phase: 'Understand options',
    title: 'Ask about confidentiality, interim measures and protection from retaliation (15)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-16',
    phase: 'Prepare',
    title: 'Record the submission reference and agreed follow-up channel (16)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-17',
    phase: 'Submit',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (17)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-18',
    phase: 'Follow up',
    title: 'Choose a trusted person or support service to accompany you (18)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-19',
    phase: 'Safety',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (19)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-20',
    phase: 'Support',
    title: 'Review the institution\'s published policy and available support options (20)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-21',
    phase: 'Understand options',
    title: 'Decide what information you feel safe sharing and with whom (21)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-22',
    phase: 'Prepare',
    title: 'Preserve relevant evidence safely without circulating intimate material (22)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-23',
    phase: 'Submit',
    title: 'Ask about confidentiality, interim measures and protection from retaliation (23)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-24',
    phase: 'Follow up',
    title: 'Record the submission reference and agreed follow-up channel (24)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-25',
    phase: 'Safety',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (25)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-26',
    phase: 'Support',
    title: 'Choose a trusted person or support service to accompany you (26)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-27',
    phase: 'Understand options',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (27)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-28',
    phase: 'Prepare',
    title: 'Review the institution\'s published policy and available support options (28)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-29',
    phase: 'Submit',
    title: 'Decide what information you feel safe sharing and with whom (29)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-30',
    phase: 'Follow up',
    title: 'Preserve relevant evidence safely without circulating intimate material (30)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-31',
    phase: 'Safety',
    title: 'Ask about confidentiality, interim measures and protection from retaliation (31)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-32',
    phase: 'Support',
    title: 'Record the submission reference and agreed follow-up channel (32)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-33',
    phase: 'Understand options',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (33)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-34',
    phase: 'Prepare',
    title: 'Choose a trusted person or support service to accompany you (34)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-35',
    phase: 'Submit',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (35)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-36',
    phase: 'Follow up',
    title: 'Review the institution\'s published policy and available support options (36)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-37',
    phase: 'Safety',
    title: 'Decide what information you feel safe sharing and with whom (37)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-38',
    phase: 'Support',
    title: 'Preserve relevant evidence safely without circulating intimate material (38)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-39',
    phase: 'Understand options',
    title: 'Ask about confidentiality, interim measures and protection from retaliation (39)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-40',
    phase: 'Prepare',
    title: 'Record the submission reference and agreed follow-up channel (40)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-41',
    phase: 'Submit',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (41)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-42',
    phase: 'Follow up',
    title: 'Choose a trusted person or support service to accompany you (42)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-43',
    phase: 'Safety',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (43)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-44',
    phase: 'Support',
    title: 'Review the institution\'s published policy and available support options (44)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-45',
    phase: 'Understand options',
    title: 'Decide what information you feel safe sharing and with whom (45)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-46',
    phase: 'Prepare',
    title: 'Preserve relevant evidence safely without circulating intimate material (46)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-47',
    phase: 'Submit',
    title: 'Ask about confidentiality, interim measures and protection from retaliation (47)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-48',
    phase: 'Follow up',
    title: 'Record the submission reference and agreed follow-up channel (48)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-49',
    phase: 'Safety',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (49)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-50',
    phase: 'Support',
    title: 'Choose a trusted person or support service to accompany you (50)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-51',
    phase: 'Understand options',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (51)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-52',
    phase: 'Prepare',
    title: 'Review the institution\'s published policy and available support options (52)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-53',
    phase: 'Submit',
    title: 'Decide what information you feel safe sharing and with whom (53)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-54',
    phase: 'Follow up',
    title: 'Preserve relevant evidence safely without circulating intimate material (54)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-55',
    phase: 'Safety',
    title: 'Ask about confidentiality, interim measures and protection from retaliation (55)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-56',
    phase: 'Support',
    title: 'Record the submission reference and agreed follow-up channel (56)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
  {
    id: 'step-57',
    phase: 'Understand options',
    title: 'Prioritise immediate safety and contact emergency help if there is imminent danger (57)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Relevant messages or emails preserved in original form',
    done: false,
  },
  {
    id: 'step-58',
    phase: 'Prepare',
    title: 'Choose a trusted person or support service to accompany you (58)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Names of trusted support people (kept privately)',
    done: false,
  },
  {
    id: 'step-59',
    phase: 'Submit',
    title: 'Identify the institution\'s Internal Committee or designated complaint mechanism (59)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Written acknowledgement or complaint reference',
    done: false,
  },
  {
    id: 'step-60',
    phase: 'Follow up',
    title: 'Review the institution\'s published policy and available support options (60)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Information about counselling, medical or accessibility support',
    done: false,
  },
  {
    id: 'step-61',
    phase: 'Safety',
    title: 'Decide what information you feel safe sharing and with whom (61)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'Institution policy and Internal Committee contact details',
    done: false,
  },
  {
    id: 'step-62',
    phase: 'Support',
    title: 'Preserve relevant evidence safely without circulating intimate material (62)',
    detail: 'You control what you choose to record or disclose. Ask the designated support or complaint contact about confidentiality, access to records, safety planning and applicable procedure before sharing details.',
    evidence: 'A private chronology written in your own words',
    done: false,
  },
];

const SUPPORT_OPTIONS = [
  { id: 'support-1', label: 'Institution policy and Internal Committee contact details', note: 'Keep this information private. Share only with a person or official channel you have chosen and trust.' },
  { id: 'support-2', label: 'A private chronology written in your own words', note: 'Keep this information private. Share only with a person or official channel you have chosen and trust.' },
  { id: 'support-3', label: 'Relevant messages or emails preserved in original form', note: 'Keep this information private. Share only with a person or official channel you have chosen and trust.' },
  { id: 'support-4', label: 'Names of trusted support people (kept privately)', note: 'Keep this information private. Share only with a person or official channel you have chosen and trust.' },
  { id: 'support-5', label: 'Written acknowledgement or complaint reference', note: 'Keep this information private. Share only with a person or official channel you have chosen and trust.' },
  { id: 'support-6', label: 'Information about counselling, medical or accessibility support', note: 'Keep this information private. Share only with a person or official channel you have chosen and trust.' },
];

const CONTACT_TEMPLATE = [
  'Subject: Request for confidential information about student support and reporting options', '',
  'Dear [Designated Support Contact / Internal Committee],', '',
  'I am a student at [institution]. I would like to understand the confidential support and reporting options available under the institution policy. Before sharing details, please explain who can access information, how confidentiality is handled, whether interim safety measures are available, and what the process involves.',
  'If possible, please suggest a safe way and time to communicate and let me know whether I may bring a support person.', '',
  'Regards,', '[Name or preferred contact method]'
].join('\\n');

function downloadText(name, value) {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}

export default function CampusHarassmentReportingGuidePage() {
  const [done, setDone] = useState({}); const [filter, setFilter] = useState('');
  const [institution, setInstitution] = useState(''); const [contact, setContact] = useState('');
  const [safeChannel, setSafeChannel] = useState(''); const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('exploring'); const [templateOpen, setTemplateOpen] = useState(false);
  const items = useMemo(() => WORKFLOW.filter((x) => [x.phase,x.title,x.detail,x.evidence].join(' ').toLowerCase().includes(filter.toLowerCase())), [filter]);
  const count = Object.values(done).filter(Boolean).length;
  const toggle = (id) => setDone((old) => ({ ...old, [id]: !old[id] }));
  const exportPlan = () => downloadText('campus-support-options-plan.txt', [
    '[NSOC26][level2][feature] Student Sexual Harassment at Higher-Education Institution Reporting Guide', 'Institution (optional): ' + (institution || 'Not entered'), 'Chosen contact (optional): ' + (contact || 'Not entered'),
    'Safe channel (optional): ' + (safeChannel || 'Not entered'), 'Status: ' + status, 'Checklist: ' + count + '/' + WORKFLOW.length, '',
    ...WORKFLOW.map((x) => (done[x.id] ? '[x] ' : '[ ] ') + x.phase + ': ' + x.title), '', 'Private notes (review before sharing):', notes,
    '', 'This file is generated locally. Store it safely and share only if you choose.'
  ].join('\\n'));
  return (
    <main className="container" style={{ maxWidth: 1080, padding: '2rem 1rem' }}>
      <header className="page-header"><p className="eyebrow">Student safety and support</p><h1>Campus Harassment Reporting Guide</h1><p>A privacy-first guide to immediate safety, support options, institutional reporting channels and careful documentation for students experiencing sexual harassment.</p></header>
      <section className="card" role="note"><h2>You are in control</h2><p>You do not need to describe what happened in this tool. You can leave every field blank, use the checklist only, or stop at any time. This page does not submit a complaint, contact the institution or store your information on a server.</p><p>If you are in immediate danger or need urgent medical help, move to a safer place if possible and contact local emergency services or a trusted person. In India, emergency response can be reached through 112. Do not delay urgent help to complete this guide.</p></section>
      <section className="card"><h2>Privacy and confidentiality</h2><ul><li>Do not enter names, detailed incident descriptions, intimate images, passwords, addresses or medical details here.</li><li>Before sharing information with an institution, ask who will receive it, who may access the record and what confidentiality limits apply.</li><li>Do not forward, upload or circulate intimate images or recordings. Preserve relevant material safely and ask a qualified support contact how to handle it.</li><li>Use a device and communication channel that you consider safe. Consider whether notifications or shared devices could reveal your activity.</li><li>You may ask whether a trusted support person, interpreter or accessibility accommodation is available.</li></ul></section>
      <section className="card"><h2>Optional contact planning</h2><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:'1rem'}}>
        <label>Institution (optional)<input value={institution} maxLength={120} onChange={(e)=>setInstitution(e.target.value)}/></label>
        <label>Chosen contact role (optional)<input value={contact} maxLength={100} onChange={(e)=>setContact(e.target.value)} placeholder="e.g. Internal Committee"/></label>
        <label>Safe communication channel (optional)<input value={safeChannel} maxLength={100} onChange={(e)=>setSafeChannel(e.target.value)} placeholder="e.g. in-person / official email"/></label>
        <label>Where you are in the process<select value={status} onChange={(e)=>setStatus(e.target.value)}><option value="exploring">Exploring options</option><option value="support">Seeking support</option><option value="preparing">Preparing to contact</option><option value="contacted">Contacted institution</option><option value="follow-up">Following up</option><option value="paused">Paused / not sure</option></select></label>
      </div></section>
      <section className="card"><div style={{display:'flex',justifyContent:'space-between',gap:'1rem',flexWrap:'wrap'}}><h2>Support and reporting checklist</h2><strong>{Math.round(count/WORKFLOW.length*100)}% complete</strong></div><progress value={count} max={WORKFLOW.length} style={{width:'100%'}} aria-label="Checklist progress"/><p>{count} of {WORKFLOW.length} optional steps marked complete. You can skip any step.</p><label htmlFor="task-filter">Find a step</label><input id="task-filter" type="search" value={filter} onChange={(e)=>setFilter(e.target.value)} placeholder="Search safety, support or reporting"/>
        {items.map((item)=><article key={item.id} className="card" style={{padding:'1rem',margin:'0.75rem 0'}}><label style={{display:'flex',gap:'.75rem',alignItems:'flex-start'}}><input type="checkbox" checked={Boolean(done[item.id])} onChange={()=>toggle(item.id)}/><span><strong>{item.phase}: {item.title}</strong><br/>{item.detail}<br/><small>May be useful: {item.evidence}</small></span></label></article>)}{items.length===0&&<p role="status">No matching steps.</p>}
      </section>
      <section className="card"><h2>Support information to consider</h2><ul>{SUPPORT_OPTIONS.map((r)=><li key={r.id}><strong>{r.label}.</strong> {r.note}</li>)}</ul></section>
      <section className="card"><h2>Ask about options before disclosing details</h2><p>You may first ask the institution to explain its process, confidentiality safeguards and available support without including a detailed account in an initial enquiry.</p><button type="button" className="btn btn-secondary" onClick={()=>setTemplateOpen((v)=>!v)} aria-expanded={templateOpen}>{templateOpen?'Hide':'Show'} confidential enquiry template</button>{templateOpen&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{CONTACT_TEMPLATE}</pre>}<button type="button" className="btn btn-secondary" onClick={()=>downloadText('confidential-support-enquiry.txt',CONTACT_TEMPLATE)}>Download template</button></section>
      <section className="card"><h2>Optional private notes</h2><label htmlFor="case-notes">Notes for your own use (not transmitted)</label><textarea id="case-notes" rows={5} maxLength={3000} value={notes} onChange={(e)=>setNotes(e.target.value)} style={{width:'100%'}} placeholder="You can leave this blank. Avoid names, explicit details and sensitive information."/><p>{notes.length}/3000 characters. Consider whether keeping notes on this device is safe.</p></section>
      <section className="card"><h2>Institutional routes and support</h2><ol><li>Check the institution's current policy and identify its Internal Committee (IC) or other designated complaint mechanism. Confirm the contact through the institution's official website or office.</li><li>Ask about the applicable process, timelines, confidentiality, support person options, accessibility and interim measures.</li><li>In India, the Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act framework may be relevant to educational institutions; confirm the correct committee and process for your situation rather than relying on this guide as a legal interpretation.</li><li>If you are unsure where to start, a trusted faculty member, student welfare office, counsellor, legal aid service or qualified adviser may help explain options.</li><li>If the institution route is unavailable or unsafe, seek independent qualified advice about the appropriate official authority.</li></ol></section>
      <section className="card"><h2>Export or clear this workspace</h2><p>Export creates a text file locally. Review it carefully before saving or sharing it. This page does not transmit the contents.</p><button type="button" className="btn btn-primary" onClick={exportPlan}>Download optional support plan</button><button type="button" className="btn btn-secondary" onClick={()=>{setDone({});setNotes('');setFilter('');setStatus('exploring');}}>Clear checklist and notes</button></section>
    </main>
  );
}
