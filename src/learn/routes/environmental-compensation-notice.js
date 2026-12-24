export default [
  {
    path: 'environmental-compensation-notice',
    title: 'Environmental compensation notice review and appeal preparation',
    summary:
      'Find dates, issuing authorities, cited provisions and response instructions in redacted text. Compare the governing order and prepare a document checklist.',
    load: () => import('../../features/environmentalNotice/NoticeGuide.jsx'),
  },
];
