// Safe triage helpers for public road-sign defect reports.
export const ROAD_SIGN_DEFECT_TYPES=Object.freeze([
  "Sign face unreadable",
  "Sign missing",
  "Signpost leaning",
  "Sign obstructed by vegetation",
  "Reflective surface damaged",
  "Incorrect or conflicting direction",
  "Roadwork sign left in place",
  "Sign damaged by impact",
  "Sign obscured by advertisement",
  "Missing accessibility information",
  "Duplicate or inconsistent sign",
  "Repair request unanswered"
]);
export function classifyRoadSignDefect(description=''){
 const text=String(description).toLowerCase();const patterns=[['Sign face unreadable',['unreadable','faded','cannot read']],['Sign missing',['missing sign','sign absent']],['Signpost leaning',['leaning','unstable post']],['Sign obstructed by vegetation',['vegetation','branches','foliage']],['Reflective surface damaged',['reflective','night visibility']],['Incorrect or conflicting direction',['wrong direction','conflicting direction']],['Roadwork sign left in place',['temporary sign','roadwork sign']],['Sign damaged by impact',['impact','collision','broken sign']],['Sign obscured by advertisement',['advertisement','banner','poster']],['Missing accessibility information',['accessible wayfinding','pedestrian information']],['Duplicate or inconsistent sign',['duplicate sign','inconsistent sign']],['Repair request unanswered',['no response','unanswered report']]];
 const matches=patterns.filter(([,terms])=>terms.some(t=>text.includes(t))).map(([type])=>type);return {primary:matches[0]||'Needs manual classification',alternatives:matches.slice(1),note:'Confirm the road owner and maintenance responsibility before routing the report.'};
}
export function assessRoadReport({locationKnown=false,defectDescribed=false,roadOwnerChecked=false,safeEvidenceAvailable=false,referenceRecorded=false}={}){
 const gaps=[];if(!locationKnown)gaps.push('Record an approximate location and public landmark.');if(!defectDescribed)gaps.push('Describe the sign defect factually.');if(!roadOwnerChecked)gaps.push('Identify the road owner or responsible authority.');if(!safeEvidenceAvailable)gaps.push('Use only evidence collected from a safe public location.');if(!referenceRecorded)gaps.push('Retain the official acknowledgement reference.');return {ready:gaps.length===0,gaps,status:gaps.length?'Report preparation incomplete':'Ready for official-channel submission'};
}
export function buildRoadSignReport({location='',signType='',defect='',date='',safetyConcern=''}={}){
 return ['Subject: Public road-sign inspection request','Approximate location: '+(location||'[landmark / road segment]'),'Sign type: '+(signType||'[sign type]'),'Observed defect: '+(defect||'[factual description]'),'Observed on: '+(date||'[date]'),'Safety context: '+(safetyConcern||'[optional factual context]'),'Please confirm the responsible road owner, inspection route and acknowledgement reference.'].join('\\n');
}
