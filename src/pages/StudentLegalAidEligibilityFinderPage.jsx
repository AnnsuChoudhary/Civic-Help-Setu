import{useMemo,useState}from'react';const GUIDE={
  "n": 4561,
  "slug": "legal-aid-free-legal-services-eligibility",
  "component": "StudentLegalAidEligibilityFinderPage",
  "route": "/student-support/legal-aid-eligibility",
  "title": "Student Legal Aid and Free Legal Services Eligibility Finder",
  "subtitle": "Explore broad legal-services eligibility categories and find the National, State, District or Taluk Legal Services Authority responsible for the next step.",
  "topics": [
    "Broad statutory eligibility categories under legal-services law",
    "National, State, District and Taluk authority responsibilities",
    "Legal aid clinic and panel lawyer access routes",
    "Documents that may help explain the matter without oversharing",
    "Application acknowledgement, screening and follow-up"
  ],
  "steps": [
    "Describe the type of legal issue in general terms and identify the state/UT where assistance is needed; do not enter names or case numbers here.",
    "Review the broad eligibility categories in the Legal Services Authorities Act and current NALSA guidance; final eligibility is decided by the competent authority.",
    "Find the relevant State Legal Services Authority or District Legal Services Authority and ask whether a Taluk committee or legal aid clinic handles the matter.",
    "Contact the authority through its official website, office or helpline and ask what documents are necessary before sharing sensitive records.",
    "Keep the acknowledgement and ask for the published review or grievance route if assistance is declined or delayed."
  ],
  "checklist": [
    "State/UT and district of the matter",
    "General matter type and urgent safety concern, if any",
    "Broad eligibility category to discuss with the authority",
    "Official DLSA/SLSA contact verified",
    "Acknowledgement and next follow-up step"
  ],
  "authorities": [
    {
      "name": "National Legal Services Authority (NALSA)",
      "role": "National legal aid eligibility, schemes and authority directory",
      "url": "https://nalsa.gov.in/"
    },
    {
      "name": "Department of Justice",
      "role": "Official justice administration and legal aid programme information",
      "url": "https://doj.gov.in/"
    },
    {
      "name": "Tele-Law",
      "role": "Government legal advice access programme information",
      "url": "https://tele-law.in/"
    }
  ],
  "warning": "This is an information guide, not legal advice or an eligibility decision. Legal aid is subject to statutory criteria and assessment by the competent Legal Services Authority. No lawyer, case outcome or response time is guaranteed.",
  "follow": "If the first office is not responsible, ask it to identify the correct SLSA, DLSA or Taluk Legal Services Committee. For an urgent threat or immediate danger, contact emergency services rather than waiting for an online legal-aid response."
};export default function StudentLegalAidEligibilityFinderPage(){const[q,setQ]=useState(''),[checks,setChecks]=useState([]),[stage,setStage]=useState('not-started'),[memo,setMemo]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecks(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4561</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Confirm the current state/UT process and the exact certificate requested.</p></header><section className="card"><h2>Find the responsible authority</h2><label htmlFor="authority-search">Search official sources</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search authority or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the relevant state/UT department or district authority's official website.</p>}</section><section className="card"><h2>Understand the route</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2><p>Use this locally; do not enter case details, names or identity numbers.</p>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checks.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checks.length} of {GUIDE.checklist.length} checks complete.</p></section><section className="card"><h2>Private follow-up marker</h2><label htmlFor="stage">Progress</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying authority</option><option value="preparing">Preparing information</option><option value="contacted">Authority contacted</option><option value="follow-up">Follow-up required</option></select><label htmlFor="memo">Non-sensitive reminder</label><textarea id="memo" className="input-field" rows="3" value={memo} onChange={e=>setMemo(e.target.value)} placeholder="Write only a general next step"/><p role="status">Progress: {stage.replace('-', ' ')}. Notes remain in this page session and are not submitted.</p></section><section className="card"><h2>Safeguards and escalation</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline support where needed. Share supporting documents only with the competent authority through its verified channel.</p></section></main>}