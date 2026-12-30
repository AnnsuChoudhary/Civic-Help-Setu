import {describe,expect,it} from 'vitest';
import guide from '../../data/nsoc26-guides/8137-emergency-public-food-safety-incident-notice-inspection-authority-tracker.js';
import {foodSafetyFixtures} from '../../features/nsoc26-8137-food-safety/domainFixtures';
import * as rules from '../../features/nsoc26-8137-food-safety/domainRules';
describe('issue #8137 food-safety incident notice workspace',()=>{
 const w=guide.workspaceConfig.domainWorkflow;
 it('registers the issue-specific specialist tab and rules',()=>{expect(w.domainKey).toBe('food-safety');expect(guide.workspaceConfig.domainRules.validateEntry).toBe(rules.validateEntry);});
 it('captures issuing authority, affected area, facility, date, status and source',()=>{const keys=w.fields.map(f=>f.name);for(const k of ['authority','affectedArea','facilityType','noticeDate','noticeStatus','sourceUrl','verifiedAt'])expect(keys).toContain(k);});
 it('does not collect patient identifiers or make safety determinations',()=>{expect(JSON.stringify(w.fields)).not.toMatch(/patient name|phone number|aadhaar/i);expect(w.boundary).toMatch(/does not declare food safe or unsafe/i);});
 it('uses synthetic records and not live incident claims',()=>{expect(foodSafetyFixtures.length).toBeGreaterThanOrEqual(3);expect(foodSafetyFixtures.every(r=>r.id.startsWith('sample-'))).toBe(true);});
 it('includes correction, withdrawal and inspection-pending states',()=>{expect(w.statuses).toContain('withdrawn');expect(w.statuses).toContain('corrected');expect(w.statuses).toContain('authority-review');});
 it('includes a conflict detector for contradictory notices',()=>{expect(rules.findConflictingNotices(foodSafetyFixtures,w).length).toBeGreaterThan(0);});
});
