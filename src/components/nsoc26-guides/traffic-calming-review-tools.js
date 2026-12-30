// Decision-support helpers for preparing a public traffic-calming request.
// These functions do not make engineering determinations or transmit submissions.
export const REVIEW_STAGES=Object.freeze(['Draft','Ready to submit','Submitted','Acknowledged','Site review planned','Assessment in progress','Response recorded','Closed by authority']);
export const ROAD_CLASSES=Object.freeze(['National highway','State highway','District road','Municipal street','Rural or village road','Private or institutional road','Not yet confirmed']);
export const ENGINEERING_REVIEW_AREAS=Object.freeze(['Traffic volume and operating conditions','Pedestrian crossing demand','Cyclist movement and connectivity','Accessibility and inclusive design','Emergency vehicle access','Drainage and flood risk','Road geometry and sight distance','Signage and road markings','Public transport and loading activity','Maintenance and construction impacts']);
const normalize=value=>String(value??'').trim();
export function classifyTrafficCalmingConcern(description=''){
 const value=normalize(description).toLowerCase();
 const rules=[['Speeding concern near a public facility',['speeding','vehicles too fast','high speed']],['Pedestrian crossing visibility',['crossing','pedestrian visibility','not yielding']],['School-zone arrival and dismissal',['school','dismissal','school zone']],['Traffic calming device condition',['speed table','raised crossing','damaged calming']],['Heavy vehicle through-traffic',['heavy vehicle','truck','lorry']],['Speed limit and sign consistency',['speed limit','sign inconsistency','limit sign']],['Near-miss or conflict location',['near miss','conflict','turning vehicle']],['Traffic calming accessibility concern',['wheelchair','tactile','accessibility','mobility aid']],['Emergency access concern',['ambulance','fire engine','emergency access']],['Noise and vibration concern',['noise','vibration']],['Traffic calming request unanswered',['no response','unanswered','acknowledgement']],['Construction or maintenance defect',['work zone','construction','temporary works']]];
 const matches=rules.filter(([,terms])=>terms.some(term=>value.includes(term))).map(([label])=>label);
 return {primary:matches[0]||'Needs manual classification',alternatives:matches.slice(1),note:'Suggested category only. A competent road authority must assess the location and determine any engineering response.'};
}
export function assessTrafficCalmingRequest({locationKnown=false,concernDescribed=false,roadOwnerChecked=false,accessibilityConsidered=false,safeEvidenceConfirmed=false,officialChannelChecked=false}={}){
 const gaps=[];
 if(!locationKnown)gaps.push('Record an approximate public road segment or landmark.');
 if(!concernDescribed)gaps.push('Describe the concern factually without claiming an unmeasured speed.');
 if(!roadOwnerChecked)gaps.push('Check the road owner or competent authority using an official source.');
 if(!accessibilityConsidered)gaps.push('Consider pedestrian, cyclist and disability access needs.');
 if(!safeEvidenceConfirmed)gaps.push('Confirm that observations and any images were collected from a safe public place.');
 if(!officialChannelChecked)gaps.push('Find the authority\'s current official request or grievance channel.');
 return {ready:gaps.length===0,gaps,status:gaps.length?'Preparation in progress':'Ready for review before official submission'};
}
export function assessEngineeringReview({ownerIdentified=false,siteReviewStatus='Not requested',trafficDataStatus='Not available',accessibilityReview=false,emergencyAccessReview=false,authorityResponse=false}={}){
 const gaps=[];
 if(!ownerIdentified)gaps.push('Confirm the road-owning authority and responsible engineering unit.');
 if(siteReviewStatus==='Not requested')gaps.push('Ask whether a site review is appropriate and how it will be scheduled.');
 if(trafficDataStatus==='Not available')gaps.push('Ask the authority whether traffic data or an on-site assessment is needed.');
 if(!accessibilityReview)gaps.push('Record whether accessible pedestrian movement has been considered.');
 if(!emergencyAccessReview)gaps.push('Record whether emergency access needs specialist review.');
 if(!authorityResponse)gaps.push('Retain an official response or acknowledgement before recording a decision.');
 return {complete:gaps.length===0,gaps,status:gaps.length?'Engineering review information incomplete':'Review information recorded; this is not an approval'};
}
export function buildTrafficCalmingRequest({location='',roadClass='',facility='',concern='',timeWindow='',requestedReview='',accessibility='',reference=''}={}){
 return ['Subject: Request for traffic-calming and road-safety engineering review','Approximate public location: '+(normalize(location)||'[road segment / public landmark]'),'Road class: '+(normalize(roadClass)||'[if known; otherwise request confirmation]'),'Nearby public facility: '+(normalize(facility)||'[optional public facility]'),'Observed concern: '+(normalize(concern)||'[factual description]'),'Relevant time window: '+(normalize(timeWindow)||'[date / broad time period]'),'Review requested: '+(normalize(requestedReview)||'[site review / crossing assessment / traffic engineering review]'),'Accessibility considerations: '+(normalize(accessibility)||'[pedestrian, cycle and disability access]'),'Prior reference: '+(normalize(reference)||'[if applicable]'),'Please confirm the competent road authority, acknowledgement reference, review process and next communication. This request does not prescribe a design or imply engineering approval.'].join('\\n');
}
export function validatePublicSource(value=''){
 const source=normalize(value);if(!source)return {valid:true,empty:true,message:'No source supplied.'};
 try{const url=new URL(source);if(!['https:','http:'].includes(url.protocol)||url.username||url.password)return {valid:false,message:'Use a public HTTP(S) URL without embedded credentials.'};return {valid:true,empty:false,message:'URL syntax accepted; verify that the page is an official, current authority source.'};}
 catch{return {valid:false,empty:false,message:'Enter a valid public HTTP(S) URL.'};}
}
export function getTrafficCalmingEvidenceGuidance(){return ['Prefer a general location and public landmark over a private residential address.','Do not include identifiable faces, children, vehicle registration plates or private contact details in public evidence.','Label observations with dates and time windows; do not present them as measured traffic data.','Use only official road-owner and grievance channels for submissions.','Retain acknowledgement references and copies of authority responses securely.'];}
export function getEngineeringReviewQuestions(){return ['Which road authority owns or controls this road segment?','What site assessment or traffic data would be relevant to the concern?','How will pedestrian, cyclist and disability access be considered?','Could any proposed measure affect emergency services, drainage or public transport?','What standards and design criteria will the competent authority apply?','How will the authority communicate the review findings and reasons for its decision?'];}
export function getStageDefinition(stage){
 const definitions={Draft:'A local working note; nothing has been sent.', 'Ready to submit':'Preparation appears complete; submission still needs to occur through the official channel.',Submitted:'The user reports submitting the request; retain the authority acknowledgement if available.',Acknowledged:'An official acknowledgement has been recorded; technical review is not implied.','Site review planned':'The authority has communicated a proposed site review; verify date and scope.','Assessment in progress':'The authority indicates an assessment is underway; no outcome is implied.','Response recorded':'A response has been received and recorded; read its exact scope and any next steps.','Closed by authority':'The authority has communicated closure; retain the reason and any available review route.'};
 return definitions[stage]||'Unrecognised stage. Confirm the status from an official communication.';
}
