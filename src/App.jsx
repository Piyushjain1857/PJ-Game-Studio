import React, { Suspense, lazy, useEffect, useState } from 'react';
import MainLayout from './layouts/MainLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import { AboutPage, ContactPage, PrivacyPage, TermsPage, NotFoundPage } from './pages/InfoPages.jsx';
import { fetchPublishedGames } from './services/catalogueService.js';
import { useRouter } from './hooks/useRouter.js';
import { usePortalPrefs } from './hooks/usePortalPrefs.js';

const GamePage = lazy(() => import('./pages/GamePage.jsx'));

export default function App() {
  const { pathname, navigate } = useRouter();
  const { favorites, recent, toggleFavorite, recordRecent } = usePortalPrefs();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublishedGames()
      .then((list) => {
        if (active) {
          setGames(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load games catalogue');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  let pageNode = null;

  if (loading) {
    pageNode = (
      <div className="prose-card" style={{ textAlign: 'center' }}>
        <p>Loading PJ Game Studio catalogue...</p>
      </div>
    );
  } else if (error) {
    pageNode = (
      <div className="prose-card">
        <h1>Catalogue Unavailable</h1>
        <p>{error}</p>
      </div>
    );
  } else if (pathname === '/' || pathname === '/index.html') {
    pageNode = (
      <HomePage
        games={games}
        initialCategory="All"
        favorites={favorites}
        recent={recent}
        onToggleFavorite={toggleFavorite}
        onNavigate={navigate}
      />
    );
  } else if (pathname.startsWith('/category/')) {
    const rawCat = decodeURIComponent(pathname.replace('/category/', '').split('/')[0] || '');
    const matchedCat = games.find((g) => g.category.toLowerCase() === rawCat.toLowerCase())?.category || 'All';
    pageNode = (
      <HomePage
        games={games}
        initialCategory={matchedCat}
        favorites={favorites}
        recent={recent}
        onToggleFavorite={toggleFavorite}
        onNavigate={navigate}
      />
    );
  } else if (pathname.startsWith('/games/')) {
    const slug = decodeURIComponent(pathname.replace('/games/', '').split('/')[0] || '');
    pageNode = (
      <Suspense fallback={<div className="prose-card"><p>Loading game arena...</p></div>}>
        <GamePage
          slug={slug}
          games={games}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
          onRecordRecent={recordRecent}
          onNavigate={navigate}
        />
      </Suspense>
    );
  } else if (pathname === '/about') {
    pageNode = <AboutPage onNavigate={navigate} />;
  } else if (pathname === '/contact') {
    pageNode = <ContactPage />;
  } else if (pathname === '/privacy') {
    pageNode = <PrivacyPage />;
  } else if (pathname === '/terms') {
    pageNode = <TermsPage />;
  } else {
    pageNode = <NotFoundPage onNavigate={navigate} />;
  }

  return (
    <MainLayout pathname={pathname} onNavigate={navigate}>
      {pageNode}
    </MainLayout>
  );
}
