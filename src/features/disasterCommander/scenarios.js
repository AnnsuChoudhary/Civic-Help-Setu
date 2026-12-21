export const pack = {
  version: 1,
  cases: [
    {
      id: 'flood',
      title: 'Flood',
      place: 'Reedbank',
      objective: 'Balance requests across a split river ward as crossing capacity changes.',
      stock: { shelter: 2, water: 2, transport: 2, messages: 1 },
      levels: [
        {
          title: 'River crossing',
          slots: 2,
          requests: ['transport', 'shelter', 'water'],
          evidence:
            'The east bank has one remaining shuttle window. The hall requests shelter space and the depot requests water. Only the shuttle window expires this round.',
          hint: 'Which request has a closing window?',
        },
        {
          title: 'Bridge closure',
          slots: 1,
          requests: ['messages', 'water'],
          evidence:
            'The shuttle reached the hall. The new crossing schedule is audio only. The hall needs a captioned copy before the next departure. A water request also arrived.',
          hint: 'Who cannot use the new schedule?',
          fallback: {
            requests: ['shelter', 'messages'],
            evidence:
              'The shuttle window closed unused. The east bank opened a waiting hall with no shelter spaces. The hall also requests a multi-format update, but space is due first.',
            hint: 'Which request is due first at the waiting hall?',
          },
        },
        {
          title: 'Supply barge',
          slots: 2,
          requests: ['water', 'messages'],
          evidence:
            'The barge restores two dispatch slots. The depot has a water order due this round. A second team wants an accessible bulletin for tomorrow.',
          hint: 'Compare the two deadlines.',
        },
      ],
    },
    {
      id: 'heat',
      title: 'Heat',
      place: 'Sunfield',
      objective: 'Share cooling spaces and supply runs between the market and library.',
      stock: { shelter: 2, water: 2, transport: 1, messages: 2 },
      levels: [
        {
          title: 'Market shift',
          slots: 2,
          requests: ['water', 'messages', 'shelter'],
          evidence:
            'The market refill order closes this round. The library also requests a cooling space and a large-print schedule for a later shift.',
          hint: 'Look for the order that closes now.',
        },
        {
          title: 'Library queue',
          slots: 1,
          requests: ['shelter', 'transport'],
          evidence:
            'The market refill arrived. A power change leaves just one dispatch slot. The library reports a queue for its last cooling space. A shuttle is requested for later.',
          hint: 'Which request already has a queue?',
          fallback: {
            requests: ['transport', 'shelter'],
            evidence:
              'The market missed its refill window. Its replacement shipment needs a shuttle booking now. The library requests cooling space for the next shift.',
            hint: 'Which booking closes before the next shift?',
          },
        },
        {
          title: 'Schedule change',
          slots: 2,
          requests: ['messages', 'water'],
          evidence:
            'Two teams are available again. The new library hours are posted as an image only. An audio and large-print version is due now. The next refill is due later.',
          hint: 'Which formats are missing from the image?',
        },
      ],
    },
    {
      id: 'cyclone',
      title: 'Cyclone',
      place: 'Shell Bay',
      objective: 'Coordinate bay shelters and accessible service updates through a network outage.',
      stock: { shelter: 2, water: 1, transport: 2, messages: 2 },
      levels: [
        {
          title: 'Harbour notice',
          slots: 2,
          requests: ['messages', 'transport', 'water'],
          evidence:
            'The harbour notice is voice only. A text and pictogram version is due before the network pause. A shuttle and water order have later deadlines.',
          hint: 'Which request depends on the network window?',
        },
        {
          title: 'Network pause',
          slots: 1,
          requests: ['transport', 'shelter'],
          evidence:
            'The accessible notice arrived. One team can dispatch during the pause. The shuttle reservation expires this round. Shelter setup is scheduled later.',
          hint: 'Find the expiring reservation.',
          fallback: {
            requests: ['messages', 'shelter'],
            evidence:
              'The network paused before the accessible notice arrived. A local team can deliver printed and large-type copies now. Shelter setup is due later.',
            hint: 'Which request can the local team fill before setup?',
          },
        },
        {
          title: 'Hall handover',
          slots: 2,
          requests: ['shelter', 'water'],
          evidence:
            'Two teams are back. The hall needs shelter places for the current handover. A water order is scheduled for the following shift.',
          hint: 'Which request belongs to the current handover?',
        },
      ],
    },
  ],
};
