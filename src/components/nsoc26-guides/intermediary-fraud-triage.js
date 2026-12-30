// Safe triage helpers for suspected scheme-application intermediary fraud.
// Classification is an educational prompt, never a legal finding.
export const FRAUD_WARNING_PATTERNS = Object.freeze([
  "Guaranteed approval claim",
  "Urgent processing fee",
  "Fake application portal",
  "OTP or PIN request",
  "Remote-access request",
  "Impersonated official",
  "Unreceipted cash demand",
  "Document retention pressure",
  "Bank-account diversion",
  "Fake approval message",
  "Threat of cancellation",
  "False complaint resolution"
]);
export const FRAUD_EVIDENCE_SAFEGUARDS = Object.freeze([
  "Never disclose OTPs, passwords, PINs, CVV values, recovery codes or remote-access permissions.",
  "Redact full identity numbers, bank account details, addresses and unrelated family information before sharing evidence.",
  "Preserve original messages and receipts; keep an unedited copy in a secure personal location.",
  "Do not confront, threaten, dox or publicly accuse a suspected intermediary.",
  "Do not pay an unofficial fee to recover money or guarantee an application outcome.",
  "Use an independently verified government or bank contact, not a phone number embedded in a suspicious message.",
  "Where money or account access may be at risk, contact the bank promptly through its published fraud channel.",
  "Report only facts personally observed; label assumptions and unverified claims clearly."
]);
const indicators = [
 {pattern:"Guaranteed approval claim",terms:["guaranteed approval claim","intermediary","promises","approval","regardless","published"],priority:1},
 {pattern:"Urgent processing fee",terms:["urgent processing fee","person","demands","immediate","payment","prevent"],priority:2},
 {pattern:"Fake application portal",terms:["fake application portal","website","imitates","government","service","misleading"],priority:3},
 {pattern:"OTP or PIN request",terms:["otp or pin request","caller","agent","password","password"],priority:4},
 {pattern:"Remote-access request",terms:["remote-access request","helper","applicant","install","screen","sharing"],priority:5},
 {pattern:"Impersonated official",terms:["impersonated official","person","claims","government","officer","pressure"],priority:6},
 {pattern:"Unreceipted cash demand",terms:["unreceipted cash demand","intermediary","without","official","receipt","published"],priority:7},
 {pattern:"Document retention pressure",terms:["document retention pressure","person","insists","keeping","original","certificates"],priority:8},
 {pattern:"Bank-account diversion",terms:["bank-account diversion","person","applicant","route","benefit","funds"],priority:9},
 {pattern:"Fake approval message",terms:["fake approval message","message","claims","benefit","approved","requires"],priority:10},
 {pattern:"Threat of cancellation",terms:["threat of cancellation","caller","threatens","cancellation","unless","applicant"],priority:11},
 {pattern:"False complaint resolution",terms:["false complaint resolution","intermediary","claims","close","complaint","after"],priority:12}
];
export function classifyIntermediaryClaim(description='') {
 const text=String(description).toLowerCase();
 const matches=indicators.map((entry)=>({...entry,matched:entry.terms.filter((term)=>text.includes(term))})).filter((entry)=>entry.matched.length).sort((a,b)=>b.matched.length-a.matched.length||a.priority-b.priority);
 return {primary:matches[0]?.pattern||'Needs manual review',alternatives:matches.slice(1).map((entry)=>entry.pattern),matchedTerms:matches.flatMap((entry)=>entry.matched),confidence:matches.length?'Keyword match only':'No indicator matched',warning:'A pattern match is not proof of fraud. Verify facts independently and avoid public accusations.'};
}
export function assessExposure({sharedOtp=false,sharedPassword=false,installedRemoteAccess=false,madePayment=false,sharedBankDetails=false}={}) {
 const actions=[];
 if(sharedOtp||sharedPassword) actions.push('Contact the relevant account provider through its official security channel and change compromised credentials.');
 if(installedRemoteAccess) actions.push('Disconnect remote access, remove untrusted software with trusted support and review device security.');
 if(madePayment) actions.push('Contact the bank or payment provider promptly using its published fraud-reporting route; retain the transaction reference.');
 if(sharedBankDetails) actions.push('Ask the bank what protective controls or monitoring are appropriate for the exposed account.');
 if(!actions.length) actions.push('Do not share secrets or pay; independently verify the claim before proceeding.');
 return [...new Set(actions)];
}
export function buildFraudReportOutline({scheme='',contactRoute='',observedFacts='',paymentReference=''}={}) {
 return ['Subject: Request to review suspected scheme-application impersonation or fee demand','Scheme / service: '+(scheme||'[scheme name]'),'Contact route: '+(contactRoute||'[phone / message / website / in person]'),'Observed facts: '+(observedFacts||'[facts personally observed; avoid assumptions]'),'Payment reference: '+(paymentReference||'[omit unless relevant; redact sensitive details]'),'Please confirm the official application route, fee schedule and appropriate reporting channel.','This report describes a concern and does not assert a finding of wrongdoing.'].join('\\n');
}
export function getFraudReportingGuidance(pattern) {
 const caseItem=indicators.find((entry)=>entry.pattern===pattern);
 if(!caseItem) return {firstStep:'Verify the claim with the scheme authority independently.',evidence:'Preserve original messages and receipts safely.',route:'Use the official department, bank or cybercrime channel appropriate to the facts.'};
 return {firstStep:'Stop the requested action and verify the claim independently.',evidence:'Preserve original communications and redact credentials or unrelated personal data.',route:'Choose a reporting channel based on whether the concern involves the scheme, a payment account or suspected online impersonation.'};
}
