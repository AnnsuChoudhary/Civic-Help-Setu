export default [
  {
    path: 'essential-medicine-stock-out-reporting',
    title: 'Essential Medicine Availability & Public Hospital Stock-Out Reporting',
    summary:
      'Jurisdiction-aware guide covering central, state, district, and local-body roles (NLEM, NHM FDSI, DVDMS, state medical corporations, RKS, ULB clinics), essential-list vs formulary vs live-stock boundaries, privacy-safe draft preparation, escalation ladder, and source freshness provenance.',
    load: () =>
      import(
        '../../features/essentialMedicineStockOutReporting/EssentialMedicineStockOutReporting.jsx'
      ),
  },
];
