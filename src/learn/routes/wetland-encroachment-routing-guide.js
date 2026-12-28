export default [
  {
    path: 'wetland-encroachment-routing-guide',
    title: 'Public Wetland Encroachment Case Status & Statutory Authority Routing Guide',
    summary:
      'Identify the competent wetland authority by state, district, wetland category, and issue type; locate published boundary and notification records; submit evidence via official channels; track case stages locally; and protect private landholder and complainant data.',
    load: () =>
      import(
        '../../features/wetlandEncroachmentRoutingGuide/WetlandEncroachmentRoutingGuide.jsx'
      ),
  },
];
