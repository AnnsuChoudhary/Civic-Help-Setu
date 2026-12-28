export default [
  {
    path: 'ewaste-producer-takeback-navigator',
    title: 'Public E-Waste Producer Take-Back Obligation and Authorized Collection Route Navigator',
    summary:
      'Plain-language navigator for households, institutions, and bulk consumers to identify authorized e-waste collection channels, producer EPR take-back obligations, official registration references, handover receipt checks, and local reporting drafts for misleading claims.',
    load: () =>
      import('../../features/ewasteTakebackNavigator/EwasteProducerTakebackNavigator.jsx'),
  },
];
