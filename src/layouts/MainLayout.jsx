import React from 'react';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function MainLayout({ pathname, onNavigate, children }) {
  return (
    <div className="portal-shell">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <Navbar pathname={pathname} onNavigate={onNavigate} />
      <main id="main-content" className="portal-main container" tabIndex={-1}>
        {children}
      </main>
      <Footer pathname={pathname} onNavigate={onNavigate} />
    </div>
  );
}
