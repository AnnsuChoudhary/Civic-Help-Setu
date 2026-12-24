export const places = {
  chennai: 'Greater Chennai Corporation',
  tamil: 'Tamil Nadu • another local body',
  ndmc: 'New Delhi Municipal Council area',
  other: 'Other or unknown',
};
export const relations = {
  self: 'My own birth record', parent: 'Parent or guardian', heir: 'Legal heir',
  representative: 'Representative', other: 'Other or unsure',
};
export const categories = {
  spelling: 'Name spelling', parent: 'Parent particulars', date: 'Date or place', other: 'Other change',
};

const state = {
  state: 'Tamil Nadu', effective: '2000-01-01', checked: '2026-12-24',
  source: 'Tamil Nadu Registration of Births and Deaths Rules, 2000 · rules 1 and 11',
  url: 'https://gccapp.chennaicorporation.gov.in/birth_death_tn/rules/TNRBD%20Rules.pdf',
};
export const rules = [
  { ...state, topic: 'clerical', value: 'registrar-inquiry',
    text: 'For a clerical or formal error, the registrar holding the register enquires into the entry under rule 11(1).' },
  { ...state, topic: 'substantive', value: 'two-informed-persons',
    text: 'If the error is substantive, rule 11(4) provides for a declaration by two credible people familiar with the facts. Confirm the classification first.' },
];

export function conflicts(rows, date = new Date().toISOString().slice(0, 10)) {
  const active = rows.filter(r => r.effective <= date && (!r.until || date <= r.until));
  return active.filter(a => active.some(b => a.state === b.state && a.topic === b.topic && a.value !== b.value));
}

const prompts = {
  spelling: 'Compare the exact spelling on the extract with an earlier record. Ask which supporting record is acceptable.',
  parent: 'Identify the parent field in question. Ask which documents linking the parent to the event are accepted.',
  date: 'Compare the disputed date or place with the original event report. Ask whether an institutional letter is needed.',
  other: 'List the field privately. Ask whether this is a correction or a separate process.',
};

export function prepare(input, rows = rules) {
  const { event, registration, relation, category, type } = input;
  if (![event, registration, input.residence].every(id => Object.hasOwn(places, id)) ||
    !Object.hasOwn(relations, relation) || !Object.hasOwn(categories, category) || !['birth','death'].includes(type)) return null;
  const local = ['chennai','tamil'].includes(registration);
  const relevant = local ? rows.filter(row => row.state === state.state) : [];
  const date = new Date().toISOString().slice(0, 10);
  const active = relevant.filter(row => row.effective <= date && (!row.until || date <= row.until));
  const conflict = conflicts(active).length > 0;
  const candidate = registration === 'other' ? 'Ask the event-area registration office to locate the original register.' :
    'Start by asking the registrar for ' + places[registration] + ' because you identified it as the registration area.';
  const reasons = [];
  if (event !== registration) reasons.push('Event and registration areas differ.');
  if (registration === 'tamil') reasons.push('The exact local body is unknown.');
  if (!active.length) reasons.push('No verified local correction rule in this collection.');
  if (conflict) reasons.push('Conflicting guidance is flagged for editorial review.');
  if (type === 'death' && relation === 'self') reasons.push('Select your relationship to the deceased.');
  if (['representative','other'].includes(relation)) reasons.push('Confirm your authority to apply.');
  return {
    candidate, reasons, rules: reasons.length ? [] : active,
    prompts: [
      'Find the issuing office and register reference on your existing ' + type + ' extract.',
      prompts[category],
      relation === 'self' ? 'Ask how to show that the record is yours.' :
        'Ask what proof of relationship or authorisation is accepted for your role (' + relations[relation] + ').',
      'Confirm the current form, evidence and office before travelling or sharing documents.',
    ],
  };
}
