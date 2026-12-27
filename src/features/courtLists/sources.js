const checked = {
  version: 1,
  checked: '2026-12-27T11:34:00Z',
  published: null,
  effective: null,
  status: 'verified',
  reviewer: 'Archive source review',
};
const supreme = 'Supreme Court of India';
const delhi = 'High Court of Delhi';
export default [
  {
    id: 'sci-daily',
    scope: 'supremeList',
    versions: [
      {
        ...checked,
        authority: supreme,
        title: 'Daily cause list and other lists',
        url: 'https://www.sci.gov.in/cause-list/',
        summary:
          'Choose the daily cause list or another list type for the hearing date.',
        note: 'Compare the court number and item privately with your own record.',
      },
    ],
  },
  {
    id: 'sci-notices',
    scope: 'supremeUpdates',
    versions: [
      {
        ...checked,
        authority: supreme,
        title: 'Listing notices',
        url: 'https://www.sci.gov.in/listing-notices/',
        summary:
          'The court publishes changes to sittings and deletions from lists here.',
        note: 'Check the notice date and the affected sitting date separately.',
      },
    ],
  },
  {
    id: 'sci-sitting-20261218',
    scope: 'supremeRevision',
    versions: [
      {
        ...checked,
        authority: supreme,
        title: 'Chief Justice’s Court · change of sitting',
        url: 'https://cdnbbsr.s3waas.gov.in/s3ec0490f1f4972d133619a60c30f3559e/uploads/2026/12/2026121769.pdf',
        published: '2026-12-17',
        effective: '2026-12-18',
        summary:
          'The three-judge bench was scheduled to sit until 1 pm. A two-judge bench would take remaining matters except those requiring three judges or already partly heard.',
        note: 'This change applied only to the specified court and sitting.',
      },
    ],
  },
  {
    id: 'dhc-daily',
    scope: 'delhiList',
    versions: [
      {
        ...checked,
        authority: delhi,
        title: 'Date search and supplementary lists',
        url: 'https://delhihighcourt.nic.in/web/cause-lists/cause-list',
        summary:
          'Search by date or keyword. The index includes sitting lists, additional lists and correction notices.',
        note: 'Look for the latest numbered supplement and any correction for that bench.',
      },
    ],
  },
  {
    id: 'dhc-correction-20261224',
    scope: 'delhiRevision',
    versions: [
      {
        ...checked,
        authority: delhi,
        title: 'Court 37 · correction to item 4',
        url: 'https://delhihighcourt.nic.in/files/2026-12/cause-list/corrigendum_for_24.12.2026.pdf',
        published: '2026-12-24',
        effective: '2026-12-24',
        summary:
          'A correction replaced the entry for item 4 before Division Bench II in Court 37. Open the original correction to compare the revised entry privately.',
        note: 'No party names or case references are copied here. This was not a court-wide cancellation.',
      },
    ],
  },
  {
    id: 'ecourts-local',
    scope: 'districtList',
    versions: [
      {
        ...checked,
        authority: 'eCourts Services · District and Taluka Courts of India',
        title: 'District and local court services',
        url: 'https://services.ecourts.gov.in/ecourtindia_v6/',
        summary:
          'Open Cause Lists. Select the state, district, court complex, court and date, then choose the civil or criminal list.',
        note: 'Confirm any changes with the selected court. No district-specific revision is indexed here.',
      },
    ],
  },
];
