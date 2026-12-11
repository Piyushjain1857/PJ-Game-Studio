import React from 'react';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function MainLayout({ pathname, onNavigate, isDev, children }) {
  return (
    <div className="portal-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Navbar pathname={pathname} onNavigate={onNavigate} isDev={isDev} />
      <main id="main-content" className="portal-main">
        {children}
      </main>
      <Footer />
    </div>
  );
}
