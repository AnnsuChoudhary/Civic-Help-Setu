// Verification and accessibility checks for language-assistance listings.
export const INTERPRETATION_MODES=Object.freeze(['In person','Telephone','Video','Sign language','Written translation','Community liaison']);
export function assessLanguageListing({providerConfirmed=false,languageConfirmed=false,modeConfirmed=false,availabilityDate='',feeConfirmed=false,accessibilityConfirmed=false}={}){
 const gaps=[];if(!providerConfirmed)gaps.push('Verify the provider using an official source.');if(!languageConfirmed)gaps.push('Confirm the exact language and dialect.');if(!modeConfirmed)gaps.push('Confirm the supported interpretation mode.');if(!availabilityDate)gaps.push('Record the date on which availability was checked.');if(!feeConfirmed)gaps.push('Confirm whether any fee or eligibility condition applies.');if(!accessibilityConfirmed)gaps.push('Check access requirements and reasonable adjustments.');
 return {verified:gaps.length===0,gaps,status:gaps.length?'Needs confirmation':'Source checks complete; availability remains date-specific'};
}
export function buildAvailabilityEnquiry({language='',dialect='',mode='',date='',location='',adjustment=''}={}){
 return ['Subject: Request to confirm language assistance availability','Language / dialect: '+(language||'[language and dialect]'),'Mode: '+(mode||'[in person / phone / video / sign language / written]'),'Appointment date: '+(date||'[date and time]'),'Location or service: '+(location||'[office or service]'),'Access adjustment: '+(adjustment||'[optional adjustment]'),'Please confirm availability, any fee or booking conditions, confidentiality arrangements and the official feedback route.'].join('\\n');
}
export function validateProviderUrl(value=''){
 try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)return {valid:false,message:'Use a public HTTP(S) source without embedded credentials.'};return {valid:true,message:'URL format accepted; provider identity still needs independent confirmation.'};}
 catch{return {valid:false,message:'Enter a valid public HTTP(S) source or leave it blank.'};}
}
export function getInterpreterQualityQuestions(){return ['How is interpreter competence or qualification checked?','What confidentiality and impartiality requirements apply?','Can the resident request a different interpreter?','How are errors, omissions or complaints reviewed?','What happens if the interpreter is unavailable at the appointment time?'];}
