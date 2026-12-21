export const HOME_CATEGORY_GUIDANCE = [
  {
    id: 'identity',
    title: 'Identity & Docs',
    category: 'Identity',
    to: '/services?cat=Identity',
    description: 'Find guides for identity cards and certificates, including how to prepare proof of identity and address.',
  },
  {
    id: 'finance',
    title: 'Finance & Taxes',
    category: 'Finance',
    to: '/services?cat=Finance',
    description: 'Understand tax, bank, employment and benefit services, along with the records commonly needed to get started.',
  },
  {
    id: 'transport',
    title: 'Transport & Vehicles',
    category: 'Transport',
    to: '/services?cat=Transport',
    description: 'Explore guidance for driving licences, vehicle registration and other common transport-related documents.',
  },
  {
    id: 'land',
    title: 'Land & Revenue',
    category: 'Land',
    to: '/services?cat=Land',
    description: 'Learn about land records, property tax and mutation, including the information often needed before applying.',
  },
];

export const getHomeCategoryById = (id) =>
  HOME_CATEGORY_GUIDANCE.find((category) => category.id === id) || null;
