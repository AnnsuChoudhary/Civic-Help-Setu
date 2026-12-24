import GuideWorkspace from '../components/issue-guides/GuideWorkspace';

const CONFIG = {
  issue: 5114,
  title: 'Inter-State Address Change and Public Service Update Checklist',
  intro: 'Plan address updates after moving between states. Each department keeps separate records; completing one update does not automatically update another.',
  steps: [
    "Confirm the destination state's ordinary residence and the authority responsible for each record.",
    'Inventory ration/PDS, voter, education, utility, welfare and local service records.',
    'Check whether the service supports transfer, portability, fresh enrolment or correction.',
    'Read the destination authority's current rules and confirm residence/document requirements.',
    'Keep acknowledgements privately; do not enter full identity numbers here.',
    'After each official response, record the date and source consulted.'
  ],
  topics: [
    'Ration / public distribution',
    'Voter registration',
    'Education records',
    'Utilities',
    'Welfare services',
    'Municipal services'
  ]
};

export default function InterStateAddressChangeChecklist() {
  return (
    <GuideWorkspace
      config={CONFIG}
      storageKey="civic-guide-5114-v1"
    />
  );
}
