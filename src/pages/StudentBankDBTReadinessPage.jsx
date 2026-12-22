import{useMemo,useState}from'react';const GUIDE={
  "n": 4556,
  "slug": "bank-account-dbt-readiness-troubleshooter",
  "component": "StudentBankDBTReadinessPage",
  "route": "/student-support/bank-dbt-readiness",
  "title": "Student Bank Account Access and DBT Readiness Troubleshooter",
  "subtitle": "Understand common bank-account and Direct Benefit Transfer issues, identify the bank or scheme authority responsible, and distinguish sanction from successful credit.",
  "topics": [
    "Account name or beneficiary detail mismatch",
    "Dormant, frozen or restricted account status",
    "Aadhaar seeding and NPCI mapper status where relevant",
    "Scheme sanction versus payment file versus bank credit",
    "Bank grievance, scheme nodal officer and eligible RBI escalation"
  ],
  "steps": [
    "Identify the benefit scheme and check its official portal for sanction or payment status; a sanction does not prove that money has reached your account.",
    "Ask the bank through an official branch or support channel whether the account is active and whether any restriction or KYC issue is recorded.",
    "If the scheme requires Aadhaar-based DBT, ask the bank to explain the applicable seeding and NPCI mapper status; never share your Aadhaar number or OTP in this guide.",
    "Compare the beneficiary name and account details using official records, and request a correction only through the bank or scheme's verified channel.",
    "Retain the complaint acknowledgement and escalate to the bank's grievance officer, scheme nodal officer or RBI CMS only where the relevant route applies."
  ],
  "checklist": [
    "Scheme and official payment-status page identified",
    "Bank account active status confirmed with bank",
    "Name mismatch or account restriction clarified",
    "DBT/Aadhaar mapper requirement verified, if applicable",
    "Bank or scheme complaint acknowledgement saved privately"
  ],
  "authorities": [
    {
      "name": "DBT Bharat",
      "role": "Central government Direct Benefit Transfer programme information",
      "url": "https://dbtbharat.gov.in/"
    },
    {
      "name": "Public Financial Management System",
      "role": "Official payment and beneficiary-related status information for participating schemes",
      "url": "https://pfms.nic.in/"
    },
    {
      "name": "RBI Complaint Management System",
      "role": "Escalation for eligible unresolved bank-service complaints after the bank's process",
      "url": "https://cms.rbi.org.in/"
    }
  ],
  "warning": "DBT requirements differ by scheme and bank. Sanction, payment-file generation and actual bank credit are separate stages. Do not share bank credentials, PINs, OTPs, full account numbers or Aadhaar numbers in this tracker.",
  "follow": "Ask the bank and scheme office which stage failed and obtain a complaint reference. Use the RBI route only for eligible bank-service complaints after first approaching the bank; scheme eligibility disputes belong with the scheme authority."
};export default function StudentBankDBTReadinessPage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4556</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Verify the latest UIDAI, bank or scheme instructions before acting.</p></header><section className="card"><h2>Official service links</h2><label htmlFor="source-search">Search official authorities</label><input id="source-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search service or authority"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official portal</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the official service provider's website and confirm the responsible helpdesk.</p>}</section><section className="card"><h2>Understand the process</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Readiness checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {GUIDE.checklist.length} checks complete.</p></section><section className="card"><h2>Private follow-up marker</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking official rules</option><option value="appointment">Appointment or bank contact planned</option><option value="submitted">Request submitted</option><option value="waiting">Waiting for status</option><option value="correction">Correction or escalation needed</option></select><label htmlFor="note">Non-sensitive reminder only</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Do not enter account, Aadhaar or OTP details"/><p role="status">Status: {stage.replace('-', ' ')}. This tracker is session-only and does not access your bank or Aadhaar records.</p></section><section className="card"><h2>Privacy and escalation safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline assistance if needed. Share required documents only with the verified bank, UIDAI or scheme authority.</p></section></main>}