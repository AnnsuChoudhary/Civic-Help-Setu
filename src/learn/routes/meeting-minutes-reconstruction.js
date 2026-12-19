export default [
  {
    path: 'meeting-minutes-reconstruction',
    title: 'Public Meeting Minutes Reconstruction Game',
    summary:
      'Untimed logic puzzle with fictional agendas, attendance sheets, resolutions, and action-taken reports: recover what was decided, what remains pending, and which record proves each conclusion.',
    load: () => import('../../pages/MeetingMinutesReconstructionPage.jsx'),
  },
  {
    path: 'meeting-minutes-reconstruction/:scenarioId',
    load: () => import('../../pages/MeetingMinutesReconstructionPage.jsx'),
  },
];
