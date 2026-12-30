export default [{
  path: 'school-teacher-vacancy-coverage-dashboard',
  title: 'Government School Teacher Vacancy and Subject Coverage Dashboard',
  summary: 'Explore dated public staffing disclosures, missing subject breakdowns and correction routes.',
  load: () => import('../../features/schoolTeacherVacancyDashboard/Dashboard.jsx'),
}];
