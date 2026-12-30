import {describe,expect,it} from 'vitest';
import {findSensitivePatterns,hasSensitiveContent,privacyReview,redactSensitiveText} from './privacy.js';
describe('privacy guard for emergency civic drafts',()=>{
 it('detects Indian mobile numbers, email addresses and identity-like values',()=>{expect(hasSensitiveContent('Call 9876543210')).toBe(true);expect(hasSensitiveContent('person@example.com')).toBe(true);expect(hasSensitiveContent('123456789012')).toBe(true);});
 it('detects credential prompts without storing their values',()=>expect(findSensitivePatterns('OTP or password required')).toContain('OTP or credential'));
 it('redacts sensitive substrings before a user shares a summary',()=>{const safe=redactSensitiveText('Call 9876543210 or person@example.com');expect(safe).not.toContain('9876543210');expect(safe).not.toContain('person@example.com');});
 it('returns a reviewable privacy result',()=>{const result=privacyReview('A public notice is delayed');expect(result.safe).toBe(true);expect(result.matches).toEqual([]);});
});
