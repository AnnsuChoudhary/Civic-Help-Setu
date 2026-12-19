export default [
  {
    path: 'facility-maintenance-priority',
    title: 'Public Facility Maintenance Prioritisation Game',
    summary:
      'Untimed synthetic strategy game: weigh severity, safety, accessibility, service population, and budget across fictional roads, drains, streetlights, and public buildings.',
    load: () => import('../../pages/FacilityMaintenanceGamePage.jsx'),
  },
  {
    path: 'facility-maintenance-priority/:scenarioId',
    load: () => import('../../pages/FacilityMaintenanceGamePage.jsx'),
  },
];
