export const sources = [
  {
    title: 'India Code · Right to Information Act 2005, section 6',
    url: 'https://upload.indiacode.nic.in/showfile?actid=AC_CEN_26_36_00004_200522_1517807322955&filename=a2005-22.pdf&type=actfile#page=9',
    scope: 'India',
    effective: '12 October 2005',
    checked: '2026-12-21',
    due: '2027-06-21',
    verified: true,
    note: 'Identify the information sought and the public authority that holds it. Check its Public Information Officer and filing instructions. You do not need to explain why you want the records.',
  },
  {
    title: 'Government of India · RTI Online FAQ',
    url: 'https://www.rtionline.gov.in/faq.php',
    scope: 'India · Central public authorities',
    effective: null,
    checked: '2026-12-21',
    due: '2027-06-21',
    verified: true,
    note: 'The central portal lists participating central authorities. For municipal records, check the local authority’s official pages and the relevant state process first.',
  },
];
export function sourceStatus(source, today = new Date().toISOString().slice(0, 10)) {
  if (!source.verified || !source.checked || !source.due || !source.url || source.checked > today)
    return 'Unverified · check the official source';
  return today >= source.due ? 'Review overdue · verify before using' : 'Reviewed';
}
