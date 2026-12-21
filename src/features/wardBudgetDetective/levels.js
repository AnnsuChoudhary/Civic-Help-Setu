export const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
export const fields = {
  budget: 'B1 · Ward budget',
  award: 'T2 · Tender award',
  order: 'W3 · Work order',
  completion: 'C4 · Completion report',
};
export function buildCase(c) {
  const delta = c.completion - c.order;
  const gap = money(Math.abs(delta));
  const direction = delta > 0 ? 'above' : 'below';
  const proof = `C4 reports ${money(c.completion)}. W3 sets ${money(c.order)}. The report is ${gap} ${direction} the order. Neither document proves payment.`;
  const sample = `Please provide a copy of the ${c.attachment} cited in C4 for ${c.ref}, ${c.period}, and any recorded reconciliation of the two amounts.`;
  const missing = `C4 cites the ${c.attachment}, which ${c.purpose}. The public index lists the ${c.included} but lacks the cited attachment. That tells us only what is absent from this packet.`;
  return {
    ...c,
    sample,
    objective: `Trace project ${c.ref} for ${c.period}. Find the difference and the record that could explain it.`,
    levels: [
      {
        id: 'baseline',
        title: 'Follow the award',
        document: 'B1 to W3',
        evidence: 'What amount did the ward order after awarding the tender?',
        hint: 'A budget sets aside funds. Look for the document instructing the supplier to do the work.',
        reason: `W3 orders ${money(c.order)}, matching T2. B1 sets a ceiling of ${money(c.budget)}. C4 comes later.`,
        preferred: 'order',
        options: {
          budget: [money(c.budget), 'You picked the budget ceiling.', 'Budget used as an order'],
          order: [money(c.order), 'You linked the award to the work order.'],
          report: [money(c.completion), 'You picked the later report.', 'Report used too early'],
        },
      },
      {
        id: 'difference',
        title: 'Compare the amounts',
        document: 'W3 and C4',
        evidence: 'How does the reported value compare with the ordered value?',
        hint: 'Subtract the work order from the completion report. Keep the sign.',
        reason: proof,
        preferred: delta > 0 ? 'above' : 'below',
        options: {
          above: [
            gap + ' above the order',
            'You read the change as an increase.',
            ...(delta < 0 ? ['Direction reversed'] : []),
          ],
          below: [
            gap + ' below the order',
            'You read the change as a decrease.',
            ...(delta > 0 ? ['Direction reversed'] : []),
          ],
          ceiling: [
            money(c.budget - c.completion) + ' below the order',
            'That compares C4 with B1.',
            'Wrong baseline',
          ],
        },
      },
      {
        id: 'gap',
        title: 'Inspect the packet',
        document: 'C4 attachment index',
        evidence: 'Which supporting document is missing from the public packet?',
        hint: 'Compare the citation with the indexed attachments.',
        reason: missing,
        preferred: 'missing',
        options: {
          included: [c.included, 'This item is already indexed.', 'Existing record'],
          missing: [c.attachment, 'You located the gap in the public packet.'],
          award: ['tender award', 'T2 is already present.', 'Existing record'],
        },
        variants: [
          {
            when: { difference: 'ceiling' },
            evidence:
              'The budget comparison sent you back to W3. After checking W3 against C4, which pair should you request for review?',
            hint: 'Keep W3 as the baseline and name the unlisted C4 attachment.',
            reason: proof + ' ' + missing,
            preferred: 'pair',
            options: {
              pair: [
                'W3 and the ' + c.attachment,
                'You corrected the baseline and located the missing attachment.',
              ],
              wrong: [
                'B1 and the ' + c.included,
                'Both are already present and neither resolves the comparison.',
                'Gap unresolved',
              ],
            },
          },
        ],
      },
      {
        id: 'request',
        title: 'Frame the request',
        document: 'Records desk',
        evidence:
          'Which draft would help a records clerk find the evidence without making an accusation?',
        hint: 'Name the project, period and document.',
        reason:
          'The project reference, period and citation identify a specific record. A difference alone cannot establish wrongdoing.',
        preferred: 'specific',
        options: {
          blame: [
            'Who stole the difference?',
            'That assumes misconduct without proof.',
            'Unsupported accusation',
          ],
          specific: [sample, 'The clerk can search for the cited record.'],
          all: [
            'Send every ward document ever created.',
            'The clerk has no project or period to narrow the search.',
            'Scope unclear',
          ],
        },
      },
      {
        id: 'route',
        title: 'Choose a records route',
        document: 'Authority directory',
        evidence:
          'The fictional municipal works office holds this file. Its public register lists the project and a local information desk. What should you try first?',
        hint: 'Which office holds these records?',
        reason:
          'Check the public register for updates, then verify the municipality’s information desk and applicable state Right to Information (RTI) process. The central portal is for listed central authorities.',
        preferred: 'local',
        options: {
          local: [
            'Check the municipal register and official local RTI instructions',
            'You matched the request to the record holder.',
          ],
          central: [
            'Send every request to the central portal',
            'This municipal office is outside the listed central route.',
            'Wrong authority',
          ],
          post: [
            'Post personal details in a public comment',
            'A public comment exposes unnecessary details.',
            'Privacy concern',
          ],
        },
      },
    ],
  };
}
