// Review helpers for public notice transcription and provenance.
export const NOTICE_REVIEW_STATES=Object.freeze(['Unreviewed','OCR drafted','Human checked','Custodian confirmed','Superseded']);
export const NOTICE_REQUIRED_PROVENANCE=Object.freeze(['Issuing authority','Notice reference','Publication date','Capture date','Source location','Reviewer','Version status']);
export function assessNoticeCapture({hasOriginal=false,hasDate=false,hasIssuer=false,hasAllPages=false,ocrReviewed=false,translationReviewed=false}={}){
 const gaps=[];
 if(!hasOriginal)gaps.push('Preserve or request the original notice image or official copy.');
 if(!hasDate)gaps.push('Ask the custodian to confirm the publication date.');
 if(!hasIssuer)gaps.push('Verify the issuing authority independently.');
 if(!hasAllPages)gaps.push('Mark the record incomplete and request missing pages or annexures.');
 if(!ocrReviewed)gaps.push('Require human comparison of OCR text against the source.');
 if(!translationReviewed)gaps.push('Do not publish a translated summary until a competent reviewer checks it.');
 return {ready:gaps.length===0,gaps,publicationStatus:gaps.length?'Draft — verification required':'Ready for custodian confirmation'};
}
export function validateNoticeSourceUrl(value=''){
 try{const url=new URL(value);if(!['http:','https:'].includes(url.protocol))return {valid:false,message:'Only HTTP or HTTPS sources are accepted.'};if(url.username||url.password)return {valid:false,message:'Do not store URLs containing embedded credentials.'};return {valid:true,message:'URL format accepted; source authenticity still requires independent verification.'};}
 catch{return {valid:false,message:'Enter a valid HTTP(S) URL or leave the source field blank.'};}
}
export function buildNoticeCorrectionLog({reference='',field='',oldText='',newText='',reason='',reviewer=''}={}){
 return {reference:reference||'[notice reference]',field:field||'[field requiring correction]',previousText:oldText||'[transcribed text]',correctedText:newText||'[verified text]',reason:reason||'[reason and source for correction]',reviewer:reviewer||'[reviewer role]',recordedAt:'[record date and time]',status:'Pending custodian confirmation',rule:'Never overwrite the original source; keep a versioned correction history.'};
}
export function getNoticePublicationDecision({custodianConfirmed=false,ocrReviewed=false,privacyReviewed=false,versionChecked=false}={}){
 const checks=[['Custodian confirmation',custodianConfirmed],['Human OCR review',ocrReviewed],['Privacy review',privacyReviewed],['Current version check',versionChecked]];
 return {checks:checks.map(([label,complete])=>({label,complete})),canLabelAsVerified:checks.every(([,complete])=>complete),message:checks.every(([,complete])=>complete)?'Verified':'Keep clearly labelled as draft until every review is complete.'};
}
