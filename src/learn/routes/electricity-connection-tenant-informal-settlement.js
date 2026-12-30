export default [
  {
    path: 'electricity-connection-tenant-informal-settlement',
    title: 'Electricity Connection Guide for Tenants & Informal Settlement Residents',
    summary:
      'Jurisdiction-aware informational navigator separating legal requirements from utility-specific practices, covering verified occupancy proof alternatives, electrical safety rules, tenancy situations, and grievance routes with official source links.',
    load: () =>
      import(
        '../../features/electricityConnectionTenantInformalSettlement/ElectricityConnectionTenantNavigator.jsx'
      ),
  },
];
