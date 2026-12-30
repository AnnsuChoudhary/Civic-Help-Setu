export default [{
  path:'government-hospital-queue-appointment-navigator',
  title:'Government Hospital Queue and Appointment Access Navigator',
  summary:'Find dated hospital appointment, schedule, accessibility and grievance references.',
  load:() => import('../../features/hospitalQueueAppointment/Workspace.jsx'),
}];
