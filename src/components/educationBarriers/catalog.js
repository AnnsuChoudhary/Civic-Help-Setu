export const services = {
  ignou: ['IGNOU university website', 'Indira Gandhi National Open University', 'https://www.ignou.ac.in/'],
  nios: ['NIOS website', 'National Institute of Open Schooling', 'https://www.nios.ac.in/'],
  portal: ['Other public education portal', 'Owner unknown'],
  centre: ['Student service centre or kiosk', 'Local operator unknown']
};

// Review prompts, never automatic determinations of failure.
export const barriers = {
  keyboard: ['Keyboard', '2.1.1', 'keyboard', 'Can you reach and operate each control using only the keyboard?'],
  reader: ['Screen reader', '4.1.2', 'name-role-value', 'Does a screen reader announce each control’s name, role and current state?'],
  captions: ['Captions', '1.2.2', 'captions-prerecorded', 'Do prerecorded videos include accurate captions for speech and meaningful sounds?'],
  language: ['Language', '3.1.1', 'language-of-page', 'Does the declared page language match the main language so speech tools can pronounce it correctly?'],
  document: ['Document format', '1.3.1', 'info-and-relationships', 'Can you navigate headings and identify table headers in the document with assistive technology?']
};

export const stages = { find: 'Finding information', apply: 'Completing a form',
  learn: 'Using learning materials', support: 'Getting help' };

export const statuses = { open: 'Under review', working: 'Work in progress',
  retest: 'Fix reported, retest needed', verified: 'Reported step passed manual retest',
  reopened: 'Barrier reproduced again' };

export const notes = { accepted: 'Reports reviewed', progress: 'Remediation update reviewed',
  fix: 'Fix update reviewed', passed: 'Reviewer repeated the task successfully',
  failed: 'Reviewer still encountered the barrier' };

export function validGroup(value) {
  return [[services, value?.service], [barriers, value?.barrier], [stages, value?.stage]]
    .every(([map, key]) => typeof key === 'string' && Object.hasOwn(map, key));
}

export function validReport(value) {
  return validGroup(value) && value.consent === true && Object.keys(value).length === 4;
}
