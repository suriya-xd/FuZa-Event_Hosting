import React from 'react';
import { Calendar, Image, Trophy, User } from 'lucide-react';

import { avatarUrl } from '../lib/avatar';

export default function MobileBottomNav({ activePage, setActivePage, registeredCount = 0, user, onLogin }) {
  const triggerHaptic = () => {
    try { window.navigator?.vibrate?.(10); } catch (e) {}
  };

  const handleTabClick = (page) => {
    triggerHaptic();
    if ((page === 'profile' || page === 'media' || page === 'my-events') && !user) {
      onLogin?.('login');
      return;
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const current = (page) =>
    (page === activePage || (page === 'browse' && activePage === 'event-detail')) ? 'page' : undefined;

  return (
    <nav className="tabbar mobile-only" aria-label="Main">
      <div className="tabbar__row">
        <button type="button" className="tabbar__item" aria-current={current('browse')} onClick={() => handleTabClick('browse')}>
          <span className="tabbar__icon"><Calendar size={22} aria-hidden="true" /></span>
          Matches
        </button>

        <button type="button" className="tabbar__item" aria-current={current('media')} onClick={() => handleTabClick('media')}>
          <span className="tabbar__icon"><Image size={22} aria-hidden="true" /></span>
          Gallery
        </button>

        <button type="button" className="tabbar__item" aria-current={current('my-events')} onClick={() => handleTabClick('my-events')}>
          <span className="tabbar__icon">
            <Trophy size={22} aria-hidden="true" />
            {registeredCount > 0 && (
              <span className="tabbar__badge" aria-label={`${registeredCount} booked`}>{registeredCount}</span>
            )}
          </span>
          My matches
        </button>

        <button type="button" className="tabbar__item" aria-current={current('profile')} onClick={() => handleTabClick('profile')}>
          <span className="tabbar__icon">
            {user
              ? <img src={avatarUrl(user)} alt="" className="tabbar__avatar" />
              : <User size={22} aria-hidden="true" />}
          </span>
          {user ? 'Profile' : 'Sign in'}
        </button>
      </div>
    </nav>
  );
}
