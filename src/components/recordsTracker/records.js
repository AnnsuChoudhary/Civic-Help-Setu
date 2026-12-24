export const act = 'https://upload.indiacode.nic.in/showfile?actid=AC_CEN_26_36_00004_200522_1517807322955&filename=a2005-22.pdf&type=actfile';

export const checked = '2026-12-24';

export const authorities = [
  { id: 'nhai', name: 'National Highways Authority of India', jurisdiction: 'Central',
    categories: ['National highway works', 'Contracts and expenditure'],
    source: 'https://nhai.gov.in/nhai/sites/default/files/mix_file/RTI.pdf',
    note: 'For NHAI-held records. Confirm the relevant project office and custodian.' },
  { id: 'pwd', name: 'Delhi Public Works Department', jurisdiction: 'Delhi',
    categories: ['Delhi government works', 'Contracts and expenditure'],
    source: 'https://pwd.delhi.gov.in/',
    note: 'For works maintained by Delhi PWD. Other road owners may differ.' },
  { id: 'mcd', name: 'Municipal Corporation of Delhi', jurisdiction: 'Delhi',
    categories: ['Municipal works', 'Sanitation records'],
    source: 'https://rtionline.delhi.gov.in/nodal_officer_details.php',
    note: 'Check the Delhi RTI authority directory for the relevant municipal office.' },
];

export const statuses = ['Unanswered', 'Partially answered', 'Answered', 'Transferred'];
export const eventTypes = ['Submitted', 'Transferred', 'Clarification', 'Partial response', 'Response received', 'Appeal preparation'];
export const categories = [...new Set(authorities.flatMap(a => a.categories))];

export function likelyAuthorities(category) {
  return authorities.filter(a => a.categories.includes(category));
}

export function splitScope(original) {
  return original.split(/\n+/).map(s => s.trim()).filter(Boolean);
}

export function suggestStatus(response, item) {
  const phrase = item.text.trim().toLowerCase();
  if (!phrase || !response.toLowerCase().includes(phrase)) return 'Unanswered';
  // A text mention cannot establish that a record was supplied.
  return 'Partially answered';
}

export function addVersion(history, original, items, draft) {
  if (!original.trim() || !items.length || items.some(item => !item.text.trim()) || !draft.trim()) {
    throw new Error('Enter the original scope, at least one record item and a draft.');
  }
  return [...history, {
    version: history.length + 1, savedAt: new Date().toISOString(), original,
    items: items.map(item => ({ ...item })), draft,
  }];
}

export function buildDraft(items) {
  const groups = new Map();
  for (const item of items) {
    const key = item.authority || 'unconfirmed';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item.text);
  }
  return [...groups].map(([id, lines]) => {
    const name = authorities.find(a => a.id === id)?.name || 'Authority to confirm';
    return 'To: ' + name + '\nPlease provide copies of the following existing records, where held:\n' +
      lines.map((line, i) => (i + 1) + '. ' + line).join('\n');
  }).join('\n\n');
}
