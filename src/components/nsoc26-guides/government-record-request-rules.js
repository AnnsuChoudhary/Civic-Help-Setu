// Decision aids for official-record copy and correction requests.
export const RECORD_REQUEST_TYPES=Object.freeze(['Inspection','Ordinary extract','Certified copy','Correction','Delayed entry','Search request']);
export function classifyRecordRequest(text=''){
 const value=String(text).toLowerCase();
 const rules=[['Certified copy',['certified copy','attested copy','sealed copy']],['Inspection',['inspect','view register','record inspection']],['Correction',['correct','spelling','wrong date','mismatch']],['Delayed entry',['delayed entry','late registration']],['Search request',['cannot find','not online','missing record']]];
 const matches=rules.filter(([,terms])=>terms.some(term=>value.includes(term))).map(([type])=>type);
 return {primary:matches[0]||'Needs clarification',alternatives:matches.slice(1),note:'Confirm the exact request type and procedure with the record custodian.'};
}
export function assessCopyRequest({custodianKnown=false,recordReferenceKnown=false,copyTypeSelected=false,feeVerified=false,proofListVerified=false}={}){
 const gaps=[];if(!custodianKnown)gaps.push('Identify the office holding the original record.');if(!recordReferenceKnown)gaps.push('Ask what minimum details are needed to locate the entry.');if(!copyTypeSelected)gaps.push('Clarify whether inspection, extract or certified copy is required.');if(!feeVerified)gaps.push('Check the current official fee schedule.');if(!proofListVerified)gaps.push('Confirm the accepted proof list before sharing documents.');
 return {ready:gaps.length===0,gaps,status:gaps.length?'Preparation incomplete':'Ready to submit through the official channel'};
}
export function buildCopyRequestOutline({recordType='',office='',reference='',purpose=''}={}){
 return ['Subject: Request for record search / certified copy / correction','Record type: '+(recordType||'[record type]'),'Office: '+(office||'[record custodian]'),'Available reference: '+(reference||'[masked or partial reference]'),'Purpose: '+(purpose||'[brief purpose]'),'Please confirm the applicable procedure, fee, evidence list, acknowledgement and expected review route.','This request does not assert ownership, entitlement or a legal conclusion.'].join('\\n');
}
export function getRecordCorrectionSafeguards(){return ['Do not alter or overwrite the original record.','Keep a copy of the application and official acknowledgement.','Do not assume an online portal contains every paper register.','Use only the official payment route and retain the receipt.','Ask for a reasoned response if the request is returned or refused.'];}
