import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useLocation } from 'react-router-dom';

const SHOW_AFTER = 300;

export const shouldShowBackToTop = (pathname = '', scrollY = 0) => {
  const normalizedPath = String(pathname || '').replace(/\/+$/, '') || '/';
  const isShortAccountRoute = /^\/(?:login|signup|verify-email)(?:\/|$)/.test(normalizedPath);
  const position = Number(scrollY);

  return !isShortAccountRoute
    && Number.isFinite(position)
    && position > SHOW_AFTER;
};

const BackToTop = () => {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(shouldShowBackToTop(pathname, window.scrollY));
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [pathname]);

  const handleClick = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  if (!visible) return null;

  return (
    <button
      type="button"
      className="back-to-top"
      onClick={handleClick}
      aria-label={t('common.backToTop')}
      title={t('common.backToTop')}
    >
      <ArrowUp size={20} aria-hidden="true" />
    </button>
  );
};

export default BackToTop;
