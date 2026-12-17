export default [
  {
    path: 'public-asset-mystery',
    title: 'Public Asset Ownership Mystery',
    summary:
      'Reconcile fictional land deeds, building asset cards, handover notes, and maintenance registers to learn provenance, uncertainty, and responsible referral.',
    load: () => import('../../pages/PublicAssetMysteryPage.jsx'),
  },
  {
    path: 'public-asset-mystery/:slug',
    load: () => import('../../pages/PublicAssetMysteryPage.jsx'),
  },
];
