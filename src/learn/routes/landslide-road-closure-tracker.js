export default [
  {
    path: 'landslide-road-closure-tracker',
    title: 'Landslide-Prone Road Closure Notice & District Restoration Tracker',
    summary:
      'Consolidated civic reference for official landslide-prone road closure notices, alternate route advisories, restoration updates, preserved notice histories, authority checklists, and staleness-guarded routing warnings.',
    load: () =>
      import('../../features/landslideRoadClosure/LandslideRoadClosureTracker.jsx'),
  },
];
