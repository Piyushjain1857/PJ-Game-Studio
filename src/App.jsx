import React, { useEffect, useState } from 'react';
import MainLayout from './layouts/MainLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import GamePage from './pages/GamePage.jsx';
import { AboutPage, NotFoundPage } from './pages/InfoPages.jsx';
import { fetchCatalogue } from './services/catalogueService.js';
import { useRouter } from './hooks/useRouter.js';

const IS_DEV = Boolean(import.meta.env.DEV);

export default function App() {
  const { pathname, navigate } = useRouter();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchCatalogue({ includeDevPreview: IS_DEV })
      .then((list) => {
        if (active) {
          setGames(list);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load games catalogue.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  let content;

  if (loading) {
    content = (
      <div className="status-panel" role="status" aria-live="polite">
        <p>Loading PJ Game Studio catalogue...</p>
      </div>
    );
  } else if (error) {
    content = (
      <div className="status-panel" role="alert">
        <h1>Catalogue Error</h1>
        <p>{error}</p>
      </div>
    );
  } else if (pathname === '/' || pathname === '/index.html') {
    content = <HomePage games={games} onNavigate={navigate} isDev={IS_DEV} />;
  } else if (pathname === '/about') {
    content = <AboutPage onNavigate={navigate} />;
  } else if (pathname.startsWith('/games/')) {
    const slug = decodeURIComponent(pathname.slice('/games/'.length).split('/')[0] || '');
    content = <GamePage games={games} slug={slug} onNavigate={navigate} isDev={IS_DEV} />;
  } else {
    content = <NotFoundPage onNavigate={navigate} />;
  }

  return (
    <MainLayout pathname={pathname} onNavigate={navigate} isDev={IS_DEV}>
      {content}
    </MainLayout>
  );
}
