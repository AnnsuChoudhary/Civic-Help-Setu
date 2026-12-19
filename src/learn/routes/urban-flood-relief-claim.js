export default [
  {
    path: 'urban-flood-relief-claim',
    title: 'Urban flood relief claim and household damage documentation',
    summary:
      'Organise household flood damage, inspection milestones, official links and private community notes with privacy and human review.',
    load: () => import('../../pages/UrbanFloodReliefClaimWorkspace.jsx'),
  },
];
