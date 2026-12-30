// Preparation tools for accessible appointment adjustment requests.
export const ADJUSTMENT_CATEGORIES=Object.freeze([
  "Step-free entrance",
  "Queue and waiting accommodation",
  "Sign-language support",
  "Communication in plain language",
  "Accessible document format",
  "Companion or support person",
  "Sensory environment",
  "Remote appointment",
  "Service animal access",
  "Accessible transport or drop-off",
  "Appointment timing",
  "Adjustment request unanswered"
]);
export function assessAppointmentPlan({appointmentKnown=false,barrierDescribed=false,adjustmentRequested=false,contactVerified=false,confirmationReceived=false}={}){
 const gaps=[];if(!appointmentKnown)gaps.push('Confirm the appointment date, location and service department.');if(!barrierDescribed)gaps.push('Describe the functional access barrier in clear, non-sensitive terms.');if(!adjustmentRequested)gaps.push('State the adjustment or alternative channel requested.');if(!contactVerified)gaps.push('Verify the contact through the office official source.');if(!confirmationReceived)gaps.push('Request confirmation of the arrangement and arrival instructions.');
 return {ready:gaps.length===0,gaps,status:gaps.length?'Planning in progress':'Arrangement confirmation recorded'};
}
export function buildAdjustmentRequest({service='',date='',location='',barrier='',adjustment='',contact=''}={}){
 return ['Subject: Request for an accessible appointment arrangement','Service: '+(service||'[service / department]'),'Appointment date: '+(date||'[date and time]'),'Location: '+(location||'[office / branch]'),'Access barrier: '+(barrier||'[brief functional description]'),'Adjustment requested: '+(adjustment||'[specific adjustment or alternative]'),'Contact preference: '+(contact||'[accessible contact method]'),'Please confirm whether this arrangement can be provided and share accessible arrival instructions.'].join('\\n');
}
export function getAppointmentPrivacyGuidance(){return ['Describe the access requirement, not a detailed diagnosis.','Ask who can see the adjustment request and how long it is retained.','Use official contact details and avoid sending documents through personal messaging accounts.','Keep the acknowledgement and arrangement details in a secure location.'];}
