const NavCurrentState = () => (
  <span className="nav-current-state" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
    <span className="nav-current-state__label" style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--accent-main)' }}>
      Current
    </span>
    <span className="nav-drawer-indicator" aria-hidden="true" />
  </span>
);

export default NavCurrentState;
