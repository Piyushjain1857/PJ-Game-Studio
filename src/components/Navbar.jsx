import React, { useState } from 'react';

export function NavLink({ to, currentPath, onNavigate, children, className }) {
  const isCurrent = currentPath === to;
  const handleClick = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onNavigate(to);
  };
  return (
    <a
      href={to}
      className={className}
      aria-current={isCurrent ? 'page' : undefined}
      onClick={handleClick}
    >
      {children}
    </a>
  );
}

export default function Navbar({ pathname, onNavigate }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (to) => {
    setMenuOpen(false);
    onNavigate(to);
  };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <NavLink to="/" currentPath={pathname} onNavigate={handleNav} className="brand-link">
          <img src="/assets/logo.svg" alt="" width="38" height="38" />
          <span className="brand-text">
            <strong>PJ GAME STUDIO</strong>
            <small>Play. Enjoy. Repeat.</small>
          </span>
        </NavLink>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="portal-primary-nav"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav
          id="portal-primary-nav"
          className="primary-nav"
          aria-label="Primary"
          data-open={menuOpen ? 'true' : 'false'}
        >
          <ul>
            <li><NavLink to="/" currentPath={pathname} onNavigate={handleNav}>All Games</NavLink></li>
            <li><NavLink to="/category/arcade" currentPath={pathname} onNavigate={handleNav}>Arcade</NavLink></li>
            <li><NavLink to="/category/puzzle" currentPath={pathname} onNavigate={handleNav}>Puzzle</NavLink></li>
            <li><NavLink to="/about" currentPath={pathname} onNavigate={handleNav}>About</NavLink></li>
            <li><NavLink to="/contact" currentPath={pathname} onNavigate={handleNav}>Contact</NavLink></li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
