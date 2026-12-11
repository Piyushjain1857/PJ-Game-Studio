import React from 'react';
import { NavLink } from './Navbar.jsx';

export default function Footer({ pathname, onNavigate }) {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div>
          <strong>PJ Game Studio</strong>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>
            Play. Enjoy. Repeat. · Built by Piyush Jain (@Piyushjain1857)
          </div>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <NavLink to="/about" currentPath={pathname} onNavigate={onNavigate}>About</NavLink>
          <NavLink to="/contact" currentPath={pathname} onNavigate={onNavigate}>Contact</NavLink>
          <NavLink to="/privacy" currentPath={pathname} onNavigate={onNavigate}>Privacy Policy</NavLink>
          <NavLink to="/terms" currentPath={pathname} onNavigate={onNavigate}>Terms of Use</NavLink>
        </nav>
      </div>
    </footer>
  );
}
