import {useMemo,useState} from 'react';

const CENTRES=[{name:'Port Blair',district:'South Andaman',state:'Andaman and Nicobar Islands',address:'Supply Lane, South Andaman',mode:'Centre listing'},{name:'Model Career Centre Anantapur',district:'Anantapur',state:'Andhra Pradesh',address:'District Employment Exchange, Anantapur',mode:'Centre listing'},{name:'Cuddapah (Kadapa)',district:'Y.S.R.',state:'Andhra Pradesh',address:'District Employment Exchange, Y.S.R.',mode:'Centre listing'},{name:'Model Career Centre Chittoor',district:'Chittoor',state:'Andhra Pradesh',address:'District Employment Exchange, Chittoor',mode:'Centre listing'},{name:'Model Career Centre UEIGB Tirupati AP',district:'Chittoor',state:'Andhra Pradesh',address:'SV University Employment Bureau, Chittoor',mode:'Centre listing'}];

export default function StudentCareerCounsellingCentreGuidePage(){const[q,setQ]=useState('');

const[district,setDistrict]=useState('');

const[mode,setMode]=useState('all');

const[feedback,setFeedback]=useState('');

const centres=useMemo(()=>CENTRES.filter(c=>(!q||[c.name,c.district,c.state,c.address].join(' ').toLowerCase().includes(q.toLowerCase()))&&(!district||c.district.toLowerCase().includes(district.toLowerCase()))&&(mode==='all'||mode===c.mode)),[q,district,mode]);

return <main
  className="container section"
  aria-labelledby="career-centre-title">
<header>
<p
  className="page-header-badge">Student career guidance</p>
<h1
  id="career-centre-title"
  className="page-header-title">Student Public Career Counselling and Guidance Centre Appointment Guide</h1>
<p
  className="page-header-subtitle">Find public career guidance through the National Career Service directory, filter centre listings by district and prepare for an appointment.</p>
<p
  role="note">Directory sample checked 22 December 2026. Confirm every listing on the live official directory before travelling.</p>
</header>
<section
  className="card">
<h2>Find a career centre</h2>
<label
  htmlFor="career-search">Search centre, district or address</label>
<input
  id="career-search"
  className="input-field"
  type="search"
  value={q}
  onChange={e=>setQ(e.target.value)}/>
<label
  htmlFor="career-district">Filter by district</label>
<input
  id="career-district"
  className="input-field"
  value={district}
  onChange={e=>setDistrict(e.target.value)}
  placeholder="e.g. Anantapur"/>
<label
  htmlFor="career-mode">Service mode</label>
<select
  id="career-mode"
  className="input-field"
  value={mode}
  onChange={e=>setMode(e.target.value)}>
<option
  value="all">All verified centre listings</option>
<option
  value="Centre listing">Physical career centre listing</option>
<option
  value="online">Online NCS portal (directory link)</option>
</select>
<p
  aria-live="polite">{centres.length} directory sample(s) match. Online appointment availability is not checked.</p>
<div
  className="card-grid">{centres.map(c=>
<article
  className="card"
  key={c.name}>
<h3>{c.name}
</h3>
<p>{c.address}
</p>
<p>{c.district}, {c.state}
</p>
<p>Mode: Centre listing — contact the centre to confirm appointment and services.</p>
<p>Source: NCS Career Centre directory · Checked 22 Dec 2026</p>
<a
  href="https://ncs.gov.in/career-center"
  target="_blank"
  rel="noopener noreferrer">Verify current listing on NCS</a>
</article>)}
</div>{mode==='online'&&<p>Use the official NCS portal for online career resources and counselling information;

the directory sample above contains centre listings only.</p>}{centres.length===0&&<p
  role="status">No sample listing matches. Search the full official NCS directory for your district.</p>}
<p>
<a
  href="https://ncs.gov.in/career-center"
  target="_blank"
  rel="noopener noreferrer">Open full NCS Career Centre directory</a>
</p>
</section>
<section
  className="card">
<h2>Appointment preparation</h2>
<ul>
<li>Confirm hours, appointment mode and service scope directly with the centre.</li>
<li>Ask whether a CV, academic record or other document is needed before sharing it.</li>
<li>Discuss accessibility, language and communication needs with the centre.</li>
<li>Do not expect counselling to guarantee recruitment or placement.</li>
</ul>
</section>
<section
  className="card">
<h2>Report an incorrect listing</h2>
<label
  htmlFor="career-feedback">What needs correction? (do not enter personal counselling details)</label>
<textarea
  id="career-feedback"
  className="input-field"
  rows="3"
  value={feedback}
  onChange={e=>setFeedback(e.target.value)}
  placeholder="Centre name and public listing detail to verify"/>
<p>Submit corrections through the official NCS support route;

this page does not transmit your feedback.</p>
</section>
<section
  className="card">
<h2>Official sources</h2>
<ul>
<li>
<a
  href="https://ncs.gov.in/career-center"
  target="_blank"
  rel="noopener noreferrer">NCS Career Centre directory</a>
</li>
<li>
<a
  href="https://www.ncs.gov.in/"
  target="_blank"
  rel="noopener noreferrer">National Career Service</a>
</li>
<li>
<a
  href="https://dge.gov.in/"
  target="_blank"
  rel="noopener noreferrer">Directorate General of Employment</a>
</li>
</ul>
<p>Centre service scope and appointment status must be verified with the current listing or centre.</p>
</section>
</main>;

}