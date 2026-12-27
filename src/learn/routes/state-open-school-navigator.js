export default [
  {
    path: 'state-open-school-navigator',
    title: 'State Open School Admission, Subject Change and Practical Examination Navigator',
    summary:
      'Navigate NIOS and recognised State Open School admissions, subject corrections, practical examination rules, fee receipt verification, certificate issuance, versioned official deadlines, and portal or study-centre error escalations with visible last-verified dates and privacy-safe reference handling.',
    load: () =>
      import('../../features/stateOpenSchoolNavigator/StateOpenSchoolNavigator.jsx'),
  },
];
