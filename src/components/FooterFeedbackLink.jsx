import { Link } from 'react-router-dom';
import { MessageSquareText } from 'lucide-react';

const FooterFeedbackLink = () => (
  <Link
    to="/structured-feedback"
    className="footer-feedback-link"
    aria-label="Share feedback about Civic Help Setu"
    style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
  >
    <MessageSquareText size={15} aria-hidden="true" />
    <span>Share feedback</span>
  </Link>
);

export default FooterFeedbackLink;
