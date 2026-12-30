const PATTERNS=[
 {name:'email address',pattern:/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i},
 {name:'Indian mobile number',pattern:/\b[6-9]\d{9}\b/},
 {name:'12-digit identity number',pattern:/\b\d{12}\b/},
 {name:'OTP or credential',pattern:/\b(?:otp|one.time.password|password|pin|aadhaar|account number)\b/i}
];
export function findSensitivePatterns(value=''){const text=String(value??'');return PATTERNS.filter((item)=>item.pattern.test(text)).map((item)=>item.name);}
export function hasSensitiveContent(value=''){return findSensitivePatterns(value).length>0;}
export function redactSensitiveText(value=''){let text=String(value??'');for(const item of PATTERNS)text=text.replace(item.pattern,'[redacted]');return text;}
export function privacyReview(value=''){const matches=findSensitivePatterns(value);return {safe:matches.length===0,matches,redacted:redactSensitiveText(value)};}
