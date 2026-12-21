// Manually reviewed India sources. A publication or review date alone does
// not establish that a recall programme is still accepting claims.
const india = { level: 'national', states: [], districts: [], localBody: '' };
const manufacturer = {
  recordOrigin: 'official_manufacturer',
  authorityId: 'manufacturer_voluntary',
  category: 'electronics_chargers',
};

function powerBank(model, capacity, codes) {
  return {
    ...manufacturer,
    id: 'ikea-varmfront-' + model.toLowerCase(),
    noticeReference: 'IKEA VARMFRONT ' + model,
    brand: 'IKEA',
    manufacturerName: 'IKEA',
    authorityName: 'IKEA India',
    title: 'VARMFRONT power bank · fire hazard',
    productName: 'VARMFRONT ' + capacity + ' mAh',
    modelNumbers: [model],
    batchNumbers: codes,
    dateLabel: 'Manufacturer bulletin date (Singapore)',
    publicationDate: '2024-07-15',
    officialSourceUrl:
      'https://www.ikea.com/in/en/customer-service/about-product-product-recall-pub4a713c1d/',
    datedBulletin:
      'https://www.ikea.com/sg/en/files/pdf/ee/ef/eeef5597/ikea-is-recalling-certain-varmfront-power-banks-due-to-fire-hazard.pdf',
    hazardSummary:
      'A manufacturing fault may cause a fire. Compare the model and four-digit year/week stamp together.',
    remedyType: 'stop_use_return_refund',
    remedySummary:
      'For the affected combinations, stop use immediately. IKEA India offers a replacement or full refund at an IKEA store without a receipt. Contact IKEA for return arrangements.',
    feeOrCompensationNote: 'Full refund or replacement under the India notice.',
  };
}

export const PRODUCT_RECALL_RECORDS = Object.freeze(
  [
    powerBank('E2038', '10,400', ['2313', '2316', '2318', '2319']),
    powerBank('E2037', '5,200', ['2318', '2319', '2322']),
    {
      id: 'bis-displ-50-24',
      recordOrigin: 'official_regulator',
      authorityId: 'bis',
      authorityName: 'Bureau of Indian Standards · Faridabad',
      noticeReference: 'BIS licence 9512428117',
      brand: 'DUDEJA',
      manufacturerName: 'Dudeja Interconnect System Pvt. Ltd.',
      category: 'electronics_chargers',
      title: 'Moulded plug · heat and electrical hazard',
      productName: '6 A, 250 V AC earthed three-pin plug',
      modelNumbers: [],
      batchNumbers: ['DISPL 50/24'],
      dateLabel: 'BIS order date',
      publicationDate: '2024-10-28',
      officialSourceUrl: 'https://www.bis.gov.in/wp-content/uploads/2025/02/ProductRecall.pdf',
      hazardSummary:
        'The plug failed a heat and fire resistance test. Manufacture date 10 March 2024. BIS lists a lot and rating but no model code.',
      remedyType: 'not_specified',
      remedySummary:
        'BIS advised the manufacturer to recall this lot. The alert points to BIS Care for mark checks. No refund, replacement or repair terms are given. For clarification, the issuing office lists frbo@bis.gov.in.',
    },
    {
      ...manufacturer,
      id: 'abbott-thyronorm-aej0713',
      category: 'medicines_medical_devices',
      noticeReference: 'Abbott AEJ0713',
      brand: 'Thyronorm',
      manufacturerName: 'Abbott India',
      authorityName: 'Abbott India',
      jurisdiction: { ...india, level: 'state', states: ['Madhya Pradesh', 'Telangana'] },
      title: 'Thyronorm tablets · incorrect strength label',
      productName: 'Thyronorm tablets',
      modelNumbers: [],
      batchNumbers: ['AEJ0713'],
      publicationDate: '2023-04-27',
      officialSourceUrl: 'https://www.abbott.in/voluntary-recall-of-thyronorm-tablets.html',
      hazardSummary:
        'Some bottles from the March 2023 batch had the wrong strength printed on them. Abbott reports distribution in Madhya Pradesh and Telangana.',
      remedyType: 'not_specified',
      remedySummary:
        'Abbott lists +91 22 50461000 and +91 22 50462000 for guidance. The notice does not specify a consumer refund or replacement. Do not use this comparison to make dosing decisions.',
    },
    {
      ...manufacturer,
      id: 'apple-macbook-pro-mid-2015',
      noticeReference: 'Apple 15-inch battery recall',
      brand: 'Apple',
      manufacturerName: 'Apple',
      authorityName: 'Apple Support India',
      title: 'MacBook Pro · battery overheating',
      productName: 'MacBook Pro (Retina, 15-inch, Mid 2015)',
      modelNumbers: ['MacBook Pro (Retina, 15-inch, Mid 2015)'],
      batchNumbers: [],
      dateLabel: 'Apple information as of',
      publicationDate: '2019-08-30',
      officialSourceUrl: 'https://support.apple.com/en-in/15-inch-macbook-pro-battery-recall',
      hazardSummary:
        'Certain batteries can overheat and pose a fire risk. Only Apple can check the serial number for this programme.',
      remedyType: 'free_repair_replacement',
      remedySummary:
        'Check your serial only on Apple’s linked page. If Apple confirms eligibility, stop using the computer and arrange free battery replacement through Apple’s service options.',
      feeOrCompensationNote: 'Battery replacement is free for eligible units.',
    },
  ].map((record) =>
    Object.freeze({
      jurisdiction: india,
      status: 'published_notice',
      verificationDate: '2026-12-21',
      ...record,
    }),
  ),
);

// A supplied lookup can select reviewed IDs, never supply its own source,
// instructions or safety claims. New notices require an explicit catalogue edit.
export function reviewedNotices(rows) {
  const ids = new Set(rows.map((row) => row?.id));
  return PRODUCT_RECALL_RECORDS.filter((record) => ids.has(record.id));
}
