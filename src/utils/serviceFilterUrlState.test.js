import { describe, expect, it } from 'vitest';
import { sanitizeServiceFilterParams, writeServiceFilterUrl, readServiceFilterUrl, getFilterAnnouncement, areFilterStatesEqual } from './serviceFilterUrlState.js';
const catalogue={categories:['Certificates'],departments:['Revenue'],states:['Uttar Pradesh'],districts:['Ghaziabad']};
describe('service filter URL state',()=>{
 it('keeps only catalogue-backed options and supported values',()=>{const p=sanitizeServiceFilterParams('?cat=Certificates&dept=Unknown&unknown=x&diff=Impossible',catalogue);expect(p.get('cat')).toBe('Certificates');expect(p.has('dept')).toBe(false);expect(p.has('unknown')).toBe(false);});
 it('rejects sensitive free text and caps ordinary text',()=>{expect(sanitizeServiceFilterParams('?q=12345678901',catalogue).has('q')).toBe(false);expect(sanitizeServiceFilterParams('?q='+('a'.repeat(200)),catalogue).get('q')).toHaveLength(120);});
 it('writes patches without dropping unrelated safe filters',()=>{const q=writeServiceFilterUrl('?cat=Certificates&state=Uttar+Pradesh',{dept:'Revenue'},catalogue);expect(new URLSearchParams(q).get('cat')).toBe('Certificates');expect(new URLSearchParams(q).get('dept')).toBe('Revenue');});
 it('reads filter state and provides live-region wording',()=>{expect(readServiceFilterUrl({search:'?cat=Certificates'},catalogue).cat).toBe('Certificates');expect(getFilterAnnouncement({cat:'Certificates'})).toContain('Filters updated');expect(areFilterStatesEqual('cat=A&dept=B','dept=B&cat=A')).toBe(true);});
});
