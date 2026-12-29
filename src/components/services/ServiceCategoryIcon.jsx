import { Building2, Car, FileText, HeartPulse, Landmark, Leaf, Wallet, FolderOpen } from 'lucide-react';

const CATEGORY_ICONS = [
  { match: /identity|document|certificate|aadhaar|passport/i, Icon: FileText },
  { match: /health|medical|welfare|disability/i, Icon: HeartPulse },
  { match: /finance|tax|bank|employment|pension/i, Icon: Wallet },
  { match: /transport|vehicle|driving|traffic/i, Icon: Car },
  { match: /land|revenue|property|housing/i, Icon: Landmark },
  { match: /environment|agriculture|forest|water/i, Icon: Leaf },
  { match: /business|industry|trade|building/i, Icon: Building2 },
];

export const resolveServiceCategoryIcon = (category = '') => {
  const entry = CATEGORY_ICONS.find(({ match }) => match.test(String(category)));
  return entry?.Icon || FolderOpen;
};

const ServiceCategoryIcon = ({ category, size = 16 }) => {
  const Icon = resolveServiceCategoryIcon(category);
  return (
    <span className="service-category-icon" aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flex: `0 0 ${size}px`, width: size, height: size, lineHeight: 0 }}>
      <Icon size={size} strokeWidth={1.9} />
    </span>
  );
};

export default ServiceCategoryIcon;
