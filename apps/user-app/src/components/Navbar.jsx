import React from 'react';
import { Calendar, Image, Trophy, LogIn } from 'lucide-react';

import { avatarUrl } from '../lib/avatar';

const LEFT_LINKS = [
  { page: 'browse', label: 'Matches', icon: Calendar, needsUser: false },
  { page: 'media', label: 'Gallery', icon: Image, needsUser: true },
];

const RIGHT_LINKS = [
  { page: 'my-events', label: 'My matches', icon: Trophy, needsUser: true },
];

export default function Navbar({ activePage, setActivePage, user, onLogin }) {
  const isCurrent = (page) =>
    page === activePage || (page === 'browse' && activePage === 'event-detail');

  const go = (link) => {
    if (link.needsUser && !user) {
      onLogin?.('login');
      return;
    }
    setActivePage(link.page);
  };

  const renderLinks = (links) =>
    links.map(link => {
        const Icon = link.icon;
        return (
          <button
            key={link.page}
            type="button"
            className="topnav__link"
            aria-current={isCurrent(link.page) ? 'page' : undefined}
            onClick={() => go(link)}
          >
            <Icon size={17} aria-hidden="true" />
            {link.label}
          </button>
        );
    });

  return (
    <header className="topbar">
      <div className="wrap topbar__inner">
        <a className="skip-link" href="#main">Skip to content</a>

        <nav className="topnav topnav--left desktop-only" aria-label="Main">
          {renderLinks(LEFT_LINKS)}
        </nav>

        <a
          href="/"
          className="brand"
          aria-label="FuZa Clan, all matches"
          onClick={(e) => { e.preventDefault(); setActivePage('browse'); }}
        >
          <img src="/img/fuza-wordmark.png" alt="FuZa" className="brand__wordmark" width="240" height="143" />
        </a>

        <nav className="topnav topnav--right desktop-only" aria-label="Your account">
          {renderLinks(RIGHT_LINKS)}
          {user && (
            <button
              type="button"
              className="topnav__link"
              aria-current={activePage === 'profile' ? 'page' : undefined}
              onClick={() => setActivePage('profile')}
            >
              <img src={avatarUrl(user)} alt="" className="topnav__avatar" width="22" height="22" />
              Profile
            </button>
          )}
          {!user && (
            <button type="button" className="btn-primary topnav__signin" onClick={() => onLogin?.('login')}>
              <LogIn size={17} aria-hidden="true" />
              Sign in
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
