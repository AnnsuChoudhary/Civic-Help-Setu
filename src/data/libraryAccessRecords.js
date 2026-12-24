// A fact is [published wording in plain language, source key]. Missing fields
// are unknown. Only add corrections with dated institution confirmation.
export const fields = {
  area: 'Service area',
  membership: 'Membership',
  fees: 'Fees',
  borrowing: 'Borrowing',
  open: 'Open digital access',
  restricted: 'Restricted digital access',
  formats: 'Accessible formats',
  technology: 'Assistive technology',
  languages: 'Languages',
  physical: 'Physical access',
  reciprocal: 'Reciprocal borrowing',
};

export const records = [
  {
    id: 'anna', name: 'Anna Centenary Library', checked: '2026-12-24',
    sources: {
      membership: 'https://www.annacentenarylibrary.org/pages/view/membershipfeedetails',
      catalogue: 'https://www.annacentenarylibrary.org/pages/view/library-catalogue',
    },
    facts: {
      area: ['Chennai, Tamil Nadu', 'membership'],
      membership: ['Individual membership. For lending, applicants outside Chennai district need local address proof valid for at least one year.', 'membership'],
      fees: ['Individual • ₹250 first-time fee, ₹100 annual subscription.', 'membership'],
      borrowing: ['Individual • 4 books for 30 days. Two renewals of 15 days each.', 'catalogue'],
      languages: ['Tamil section', 'membership'],
    },
    corrections: [],
  },
  {
    id: 'du', name: 'University of Delhi Braille Library', checked: '2026-12-24',
    sources: { library: 'https://duls.du.ac.in/brll/' },
    facts: {
      area: ['University of Delhi', 'library'],
      membership: ['Supports students with visual impairments. Ask about visitor eligibility.', 'library'],
      formats: ['Braille books and audiobooks', 'library'],
      technology: ['Assistive technology available. Confirm specific equipment.', 'library'],
      physical: ['Tutorial building, ground floor. Step-free access unconfirmed.', 'library'],
    },
    corrections: [],
  },
  {
    id: 'kerala', name: 'Kerala State Central Library', checked: '2026-12-24',
    sources: { catalogue: 'https://catalogue.statelibrary.kerala.gov.in/' },
    facts: {
      area: ['Kerala', 'catalogue'],
      borrowing: ['Renewal depends on whether another member has reserved the book.', 'catalogue'],
      open: ['Public catalogue search. Catalogue entries do not establish full-text access.', 'catalogue'],
      restricted: ['Member login for reservations and renewals.', 'catalogue'],
    },
    corrections: [],
  },
  {
    id: 'ndli', name: 'National Digital Library of India', checked: '2026-12-24',
    sources: { faq: 'https://ndl.iitkgp.ac.in/faq' },
    facts: {
      area: ['Online • India', 'faq'],
      membership: ['Registration may be needed for nationally licensed content.', 'faq'],
      fees: ['Free registration. Check each publisher’s terms.', 'faq'],
      open: ['Most resources can be accessed without signing in.', 'faq'],
      restricted: ['Some content requires registration or is limited by publisher or institutional licences.', 'faq'],
      languages: ['Search in English and multiple Indian languages.', 'faq'],
    },
    corrections: [],
  },
];

export function freshness(checked, today = new Date().toISOString().slice(0, 10)) {
  const days = (Date.parse(today) - Date.parse(checked)) / 86400000;
  return days >= 0 && days <= 90 ? 'Checked' : 'Recheck with institution';
}

export function readList(raw) {
  const list = JSON.parse(raw);
  if (!Array.isArray(list) || !list.length || list.length !== new Set(list).size ||
      !list.every(id => records.some(record => record.id === id))) {
    throw new Error('Invalid library list');
  }
  return list;
}

export function citations(items) {
  return items.map(item => [
    item.name, 'Last verified ' + item.checked + ' • ' + freshness(item.checked),
    ...Object.entries(fields).map(([key, label]) => {
      const fact = item.facts[key];
      return label + ' — ' + (fact ? fact[0] + ' ' + item.sources[fact[1]] : 'Unconfirmed');
    }),
    ...item.corrections.map(change => [change.date, change.summary, change.url].join(' • ')),
  ].join('\n')).join('\n\n');
}
