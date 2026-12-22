import { useMemo, useState } from 'react';

const GUIDE = {
  "n": 4567,
  "slug": "exam-fee-refund-duplicate-payment",
  "component": "StudentExamFeeRefundGuidePage",
  "route": "/student-support/exam-fee-refund",
  "title": "Student Examination Fee Refund and Duplicate Payment Resolution Guide",
  "subtitle": "Work out whether a failed or duplicate examination payment belongs with the bank, payment gateway or examination authority, without exposing payment credentials.",
  "topics": [
    "Payment debited but application shows unpaid",
    "Duplicate debit for one examination application",
    "Payment success but receipt or confirmation is missing",
    "Refund status and escalation responsibility"
  ],
  "steps": [
    "Check the candidate portal's payment history and application status; do not repeat a payment until the official portal confirms what happened.",
    "Identify the transaction stage: bank debit, gateway response, examination authority receipt or final application confirmation.",
    "Use the examination authority's current notice to find the payment helpdesk and refund rules; save the transaction reference privately.",
    "If the gateway or bank shows a failed or duplicate debit, contact the bank or gateway through its official support route and retain the complaint acknowledgement.",
    "Escalate to the examination authority with the acknowledgement if its records do not reconcile; use the RBI CMS route only for an eligible unresolved bank-service complaint after the bank's own process."
  ],
  "checklist": [
    "Exam name and current payment/refund notice",
    "Application reference stored privately",
    "Transaction date and amount from the bank record",
    "Transaction reference (never publish it in this tracker)",
    "Bank, gateway or exam-authority acknowledgement"
  ],
  "authorities": [
    {
      "name": "Examination authority's official portal",
      "role": "First check for exam-specific payment, refund and reconciliation instructions",
      "url": "https://nta.ac.in/"
    },
    {
      "name": "National Consumer Helpline",
      "role": "Consumer grievance guidance for unresolved service issues",
      "url": "https://consumerhelpline.gov.in/"
    },
    {
      "name": "RBI Complaint Management System",
      "role": "Escalation for eligible unresolved complaints against regulated banks/payment entities",
      "url": "https://cms.rbi.org.in/"
    }
  ],
  "warning": "Refund eligibility, processing time, fees and destination depend on the examination notice, payment route and bank records. No refund or processing deadline is guaranteed. Never share card PIN, CVV, UPI PIN, OTP or net-banking password.",
  "follow": "Do not file the same complaint repeatedly. Keep the bank/gateway and examination-authority acknowledgements separate, and escalate only to the organisation responsible for the unresolved stage."
};

export default function StudentExamFeeRefundGuidePage() {
 const [query,setQuery]=useState(''); const [checked,setChecked]=useState([]); const [status,setStatus]=useState('not-started'); const [reminder,setReminder]=useState('');
 const sources=useMemo(()=>GUIDE.authorities.filter((item)=>`${item.name} ${item.role}`.toLowerCase().includes(query.trim().toLowerCase())),[query]);
 const toggle=(item)=>setChecked((current)=>current.includes(item)?current.filter((value)=>value!==item):[...current,item]);
 return <main className="container section" aria-labelledby="guide-title">
  <header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4567</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Verify the current notice and jurisdiction before acting.</p></header>
  <section className="card" aria-labelledby="route-title"><h2 id="route-title">Identify the responsible authority</h2><label htmlFor="source-search">Search official sources</label><input id="source-search" className="input-field" type="search" value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search authority or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map((source)=><article className="card" key={source.name}><h3>{source.name}</h3><p>{source.role}</p><a href={source.url} target="_blank" rel="noopener noreferrer">Open official source</a></article>)}</div>{sources.length===0&&<p role="status">No match. Return to the issuing department's official website and use the contact route in the current notice.</p>}</section>
  <section className="card" aria-labelledby="steps-title"><h2 id="steps-title">Resolution workflow</h2><ul>{GUIDE.topics.map((item)=><li key={item}>{item}</li>)}</ul><ol>{GUIDE.steps.map((item)=><li key={item}>{item}</li>)}</ol></section>
  <section className="card" aria-labelledby="evidence-title"><h2 id="evidence-title">Evidence preparation checklist</h2><p>Keep original documents and transaction references private. Tick only after checking the item.</p>{GUIDE.checklist.map((item)=><label className="checkbox-row" key={item}><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/><span>{item}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} items ready.</p></section>
  <section className="card" aria-labelledby="follow-title"><h2 id="follow-title">Private follow-up tracker</h2><label htmlFor="status">Current stage</label><select id="status" className="input-field" value={status} onChange={(event)=>setStatus(event.target.value)}><option value="not-started">Not started</option><option value="checking">Checking records</option><option value="reported">Reported to responsible authority</option><option value="acknowledged">Acknowledgement received</option><option value="escalation">Escalation required</option><option value="resolved">Resolved / no further action</option></select><label htmlFor="reminder">Non-sensitive reminder</label><textarea id="reminder" className="input-field" rows="3" value={reminder} onChange={(event)=>setReminder(event.target.value)} placeholder="Record the next safe action; do not enter passwords or identifiers"/><p role="status">Stage: {status.replace('-', ' ')}. This tracker is session-only and does not submit a request.</p></section>
  <section className="card"><h2>Privacy and escalation safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible formats or an authorised offline helpdesk if the portal is inaccessible. Do not post application documents or personal identifiers in public comments.</p></section>
 </main>;
}
