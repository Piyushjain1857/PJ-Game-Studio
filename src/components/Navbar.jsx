import React from 'react';

export default function Navbar({ pathname, onNavigate, isDev }) {
  function handleNav(e, path) {
    e.preventDefault();
    onNavigate(path);
  }

  return (
    <header className="portal-header">
      <div className="portal-header-inner">
        <a href="/" className="brand-link" onClick={(e) => handleNav(e, '/')}>
          <img
            src="/assets/branding/logo.svg"
            alt="PJ Game Studio — Play. Enjoy. Repeat."
            className="brand-logo"
            width="220"
            height="44"
          />
        </a>

        <nav aria-label="Primary">
          <ul className="nav-list">
            <li>
              <a
                href="/"
                className="nav-link"
                aria-current={pathname === '/' ? 'page' : undefined}
                onClick={(e) => handleNav(e, '/')}
              >
                Games
              </a>
            </li>
            <li>
              <a
                href="/about"
                className="nav-link"
                aria-current={pathname === '/about' ? 'page' : undefined}
                onClick={(e) => handleNav(e, '/about')}
              >
                About
              </a>
            </li>
            {isDev && (
              <li>
                <span className="badge badge-restricted" title="Development Mode Active">
                  DEV PREVIEW ENABLED
                </span>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}
