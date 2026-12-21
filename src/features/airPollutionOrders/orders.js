export const sources = [
  {
    title: 'Revised Graded Response Action Plan (GRAP)',
    date: '2026-09-29',
    id: '01fcdebf-83e1-4cfe-bc0c-d0b1470a4d4e',
    folder: 'Schedule',
  },
  {
    title: 'Stage III invoked',
    date: '2026-11-06',
    id: 'e93ab81c-af66-4c41-a6b1-41bdd4a8ff28',
    folder: 'Orders',
  },
  {
    title: 'Stage III revoked',
    date: '2026-11-17',
    id: 'b91570de-8cc1-4735-8879-28f2bc1550f2',
    folder: 'Orders',
  },
];
const schools = ['NCT of Delhi', 'Gurugram', 'Faridabad', 'Ghaziabad', 'Gautam Buddha Nagar'];
const vehicles = [...schools, 'Sonipat'];
export const locations = [...vehicles, 'Elsewhere within NCR'];
export const audiences = ['Residents', 'Schools', 'Businesses'];

export function checklist(date, place, role) {
  const [, start, end] = sources;
  if (
    !locations.includes(place) ||
    !audiences.includes(role) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return {
      status:
        'Select a valid date and a confirmed NCR location. Outside NCR or unsure? Check your local authority.',
      items: [],
    };
  if (date < start.date)
    return {
      status: 'Earlier orders are outside this snapshot. Check the register for this date.',
      items: [],
    };
  if (date > end.date)
    return {
      status:
        'This Stage III order was withdrawn on 17 November. Later restrictions are not tracked here. Check the register before acting.',
      items: [],
    };
  const status =
    date === start.date
      ? 'Stage III began on issue that day. Check timing before applying this list.'
      : date === end.date
        ? 'Stage III ended on issue that day. This list covers only the time before withdrawal.'
        : 'Stage III applied across Delhi NCR under the 6 November order.';
  const items = [];
  if (role === 'Schools') {
    items.push([
      'Classes through V · Action 8',
      schools.includes(place)
        ? 'Arrange hybrid classes with online participation wherever feasible. Leave the online choice to students and guardians where available. This was not a blanket closure.'
        : 'Check the state education order. The state could consider hybrid classes here, but the mandatory district list did not include this location.',
    ]);
  }
  if (role === 'Residents' || role === 'Schools') {
    items.push([
      'Four-wheel light vehicles · Action 4',
      vehicles.includes(place)
        ? 'Check the registration certificate. Avoid driving BS III or older petrol and BS IV or older diesel light motor vehicles. The disability exception covers adapted BS III petrol or BS IV diesel vehicles for personal use by persons with disabilities.'
        : 'This district is outside the listed vehicle zones. Verify local traffic orders separately.',
    ]);
  }
  if (role === 'Businesses') {
    items.push([
      'Industrial sites · Actions 2–3',
      'Suspend stone crushing, mining and associated activities across NCR.',
    ]);
    if (place === 'NCT of Delhi')
      items.push([
        'Freight · Actions 5–7',
        'Check registration, vehicle class and fuel. Restrictions covered Delhi-registered diesel medium goods vehicles of BS IV or below and entry of non-Delhi diesel light and medium goods vehicles of BS IV or below. Check the original clauses before dispatch.',
      ]);
  }
  items.push([
    'Building work · Action 1',
    'Pause dust-generating work such as excavation, demolition and masonry. Limited exceptions include minor indoor tile repairs. Listed projects such as hospitals and metro works still require dust and waste controls. Check project-specific directions.',
  ]);
  return { status, items };
}
