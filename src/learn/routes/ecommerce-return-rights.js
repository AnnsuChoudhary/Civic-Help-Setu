export default [
  {
    path: 'ecommerce-return-rights',
    title: 'E-commerce returns, refunds and replacements',
    summary:
      'Compare platform policies, seller terms and consumer rights in India. Make a private timeline and prepare a complaint about a missed promise.',
    load: () => import('../../features/ecommerceReturns/ReturnGuide.jsx'),
  },
];
