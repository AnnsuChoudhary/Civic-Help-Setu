import { useState, useEffect, useRef } from 'react';
import { ChevronRight, Compass, Home, ArrowDown } from 'lucide-react';
import {
  focusLandmark,
  announceToScreenReader,
  registerSkipKeyboardShortcuts,
  DEFAULT_SKIP_TARGETS,
} from '../../utils/a11yLandmarks';

/**
 * SkipToContent Component
 * Provides keyboard and screen-reader users with instant jump links to main landmarks.
 * Stays hidden off-screen until focused via Tab key or keyboard shortcut.
 *
 * Conforms to WCAG 2.1 Success Criterion 2.4.1 (Bypass Blocks).
 */
const SkipToContent = () => {
  const [isFocused, setIsFocused] = useState(false);
  const [activeTarget, setActiveTarget] = useState(null);
  const [focusedTarget, setFocusedTarget] = useState(null);
  const containerRef = useRef(null);

  // Set up global accessibility shortcut keys (Alt+M, Alt+N, Alt+F)
  useEffect(() => {
    const unregister = registerSkipKeyboardShortcuts((targetId) => {
      const success = focusLandmark(targetId);
      if (success) {
        announceToScreenReader(`Jumped directly to ${targetId.replace('-', ' ')}`);
      }
    });

    return () => unregister();
  }, []);

  const handleSkip = (targetId, label, e) => {
    if (e) e.preventDefault();
    setActiveTarget(targetId);

    const success = focusLandmark(targetId, { scrollOffset: 70 });
    if (success) {
      announceToScreenReader(`Navigated to ${label}`);
    }

    // Hide container after activation
    setIsFocused(false);
  };

  return (
    <div
      ref={containerRef}

<style>{`
  .skip-links-banner .skip-link-action--main{order:-1}
  .skip-links-banner .skip-link-action:focus-visible{outline:3px solid var(--accent-hover,#7dd3fc);outline-offset:3px}
  .skip-links-banner .skip-link-action:hover{filter:brightness(1.08);transform:translateY(-1px)}
  .skip-links-banner .skip-link-action kbd{font:inherit;font-size:.68rem}
  @media(max-width:600px){
    .skip-links-banner{left:.5rem!important;right:.5rem!important;transform:none!important;max-width:none!important}
    .skip-links-banner nav{width:100%;display:grid!important;grid-template-columns:1fr}
    .skip-links-banner .skip-link-action{justify-content:space-between;min-height:2.75rem}
    .skip-links-banner>span{margin-left:0!important;padding-left:0!important}
  }
  @media(prefers-reduced-motion:reduce){
    .skip-links-banner,.skip-links-banner *{transition:none!important;scroll-behavior:auto!important}
  }
  @media(forced-colors:active){
    .skip-links-banner{border:2px solid CanvasText;background:Canvas;color:CanvasText}
    .skip-links-banner .skip-link-action{border:1px solid LinkText;color:LinkText}
    .skip-links-banner .skip-link-action:focus-visible{outline:3px solid Highlight}
  }
`}</style>
      className={`skip-links-banner ${isFocused ? 'is-focused' : ''}`}
      role="region"
      aria-label="Accessibility Skip Links"
      style={{
        position: 'fixed',
        top: isFocused ? '0.75rem' : '-200px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 999999,
        background: 'var(--bg-card, #1e293b)',
        color: 'var(--text-primary, #ffffff)',
        border: '2px solid var(--accent-main, #38bdf8)',
        borderRadius: '0.75rem',
        padding: '0.625rem 1rem',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.4)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        transition: 'top 0.25s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.2s ease',
        opacity: isFocused ? 1 : 0,
        pointerEvents: isFocused ? 'auto' : 'none',
        maxWidth: '90vw',
        flexWrap: 'wrap',
      }}
    >
    <style>{`
      .skip-links-banner .skip-link-action--main{order:-1;font-size:.9rem;letter-spacing:.01em}
      .skip-links-banner .skip-link-action--main svg{flex:0 0 auto}
      .skip-links-banner .skip-link-action:focus-visible{outline:3px solid var(--accent-hover,#7dd3fc);outline-offset:3px}
      .skip-links-banner .skip-link-action:hover{filter:brightness(1.08);transform:translateY(-1px)}
      .skip-links-banner nav{min-width:0}
      .skip-links-banner nav a{max-width:100%;overflow-wrap:anywhere}
      .skip-links-banner nav a span{line-height:1.35}
      @media(max-width:480px){
        .skip-links-banner{padding:.55rem!important;gap:.5rem!important}
        .skip-links-banner nav{width:100%;display:grid!important;grid-template-columns:1fr}
        .skip-links-banner nav a{width:100%;justify-content:space-between}
        .skip-links-banner nav kbd{margin-left:auto}
      }
      @media(prefers-reduced-motion:reduce){
        .skip-links-banner,.skip-links-banner *{transition:none!important;scroll-behavior:auto!important}
      }
      @media(prefers-contrast:more){
        .skip-links-banner{border-width:3px}
        .skip-links-banner nav a{border:1px solid currentColor}
      }
      @media(forced-colors:active){
        .skip-links-banner{border:2px solid CanvasText;background:Canvas;color:CanvasText}
        .skip-links-banner .skip-link-action{border:1px solid LinkText;color:LinkText}
      }
    `}</style>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          fontSize: '0.8rem',
          fontWeight: '700',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          color: 'var(--accent-main, #38bdf8)',
          borderRight: '1px solid var(--border-main, rgba(255,255,255,0.15))',
          paddingRight: '0.75rem',
        }}
      >
        <Compass size={16} aria-hidden="true" />
        <span>Skip Links</span>
      </div>

      <nav
        aria-label="Skip targets"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <a
          href="#main-content"
          className="skip-link-action skip-link-action--main"
          onClick={(event) => handleSkip('main-content', 'main content', event)}
          onFocus={() => setIsFocused(true)}
          onBlur={(event) => {
            if (!containerRef.current?.contains(event.relatedTarget)) setIsFocused(false);
          }}
          style={{
            display:'inline-flex',alignItems:'center',gap:'0.4rem',
            minHeight:'2.75rem',padding:'0.45rem 0.85rem',borderRadius:'0.4rem',
            background:'var(--accent-main, #38bdf8)',color:'#07111f',
            fontWeight:800,textDecoration:'none',outlineOffset:'3px'
          }}
        >
          <ArrowDown size={14} aria-hidden="true" />
          <span>Skip to main content</span>
        </a>
        {DEFAULT_SKIP_TARGETS.filter((target) => target.id !== 'main-content').map((target, idx) => (
          <a
            key={target.id}
            href={`#${target.id}`}
            className="skip-link-action"
            aria-keyshortcuts={target.shortcut}
            onClick={(e) => handleSkip(target.id, target.label, e)}
            onFocus={() => {
              setIsFocused(true);
              setFocusedTarget(target.id);
            }}
            onBlur={(e) => {
              // Keep the skip panel visible while focus moves between its links.
              if (!containerRef.current?.contains(e.relatedTarget)) {
                setIsFocused(false);
                setFocusedTarget(null);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                handleSkip(target.id, target.label, e);
              }
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.375rem',
              padding: '0.4rem 0.75rem',
              background: idx === 0 ? 'var(--accent-main, #38bdf8)' : 'rgba(255,255,255,0.08)',
              color: idx === 0 ? '#000000' : 'var(--text-primary, #ffffff)',
              borderRadius: '0.375rem',
              fontWeight: '700',
              fontSize: '0.875rem',
              textDecoration: 'none',
              outline: focusedTarget === target.id ? '3px solid var(--accent-hover, #7dd3fc)' : 'none',
              outlineOffset: '3px',
              cursor: 'pointer',
              transition: 'background-color 0.15s ease, transform 0.15s ease',
            }}
          >
            {idx === 0 ? (
              <ArrowDown size={14} aria-hidden="true" />
            ) : (
              <ChevronRight size={14} aria-hidden="true" />
            )}
            <span>{target.label}</span>
            <kbd
              style={{
                fontSize: '0.7rem',
                opacity: 0.8,
                padding: '0.1rem 0.3rem',
                borderRadius: '0.25rem',
                background: idx === 0 ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.15)',
                marginLeft: '0.25rem',
              }}
            >
              {target.shortcut}
            </kbd>
          </a>
        ))}
      </nav>

      <span
        style={{
          fontSize: '0.75rem',
          color: 'var(--text-muted, #94a3b8)',
          marginLeft: 'auto',
          paddingLeft: '0.5rem',
        }}
      >
        Press Tab to cycle &bull; Enter to select
      </span>
    </div>
  );
};

export default SkipToContent;
