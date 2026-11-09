import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import EventBrowsePage from './pages/EventBrowsePage';
import EventDetailPage from './pages/EventDetailPage';
import MyEventsPage from './pages/MyEventsPage';
import ComingSoon from './components/ComingSoon';
import ProfilePage from './pages/ProfilePage';
import JoinModal from './components/JoinModal';
import ReceiptModal from './components/ReceiptModal';
import PolicyPages from './components/PolicyPages';
import AuthModal from './components/AuthModal';
import InviteModal from './components/InviteModal';
import { INITIAL_EVENTS, INITIAL_MEDIA, INITIAL_USER, api, supabase, normalizeEvent } from './lib/api';
import { captureUtmAttribution } from './lib/referral';

export default function App() {
  const [activePage, setActivePage] = useState('browse');
  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('fuza_events');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.map(normalizeEvent).filter(e => e.id && !e.id.startsWith('11111111') && !e.id.startsWith('22222222') && !e.id.startsWith('33333333') && !e.id.startsWith('44444444'));
    }
    return INITIAL_EVENTS;
  });
  // Media gallery is paused until photos move to Supabase Storage: photos stored as base64
  // in the database were re-downloaded on every visit and exhausted the egress quota.
  const [mediaList] = useState(() => {
    try { localStorage.removeItem('fuza_media'); } catch (_) {}
    return INITIAL_MEDIA;
  });
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fuza_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Lets the auth listener (registered once on mount) see the current user without re-subscribing.
  const userIdRef = useRef(user?.id ?? null);
  useEffect(() => {
    userIdRef.current = user?.id ?? null;
  }, [user?.id]);

  const [registeredEventIds, setRegisteredEventIds] = useState(() => {
    const saved = localStorage.getItem('fuza_registered_ids');
    return saved ? JSON.parse(saved) : [];
  });

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [policyTab, setPolicyTab] = useState('terms');

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteTargetEvent, setInviteTargetEvent] = useState(null);

  const handleOpenInviteModal = (event) => {
    setInviteTargetEvent(event || selectedEvent);
    setShowInviteModal(true);
  };

  const handleOpenAuth = (mode = 'login') => {
    setAuthMode(mode);
    setShowAuthModal(true);
  };

  // Landing from the Supabase password-reset email (redirectTo = /reset-password)
  useEffect(() => {
    if (window.location.pathname === '/reset-password') {
      handleOpenAuth('reset');
    }
  }, []);

  const closeAuthModal = () => {
    setShowAuthModal(false);
    if (window.location.pathname === '/reset-password') {
      window.history.replaceState({}, '', '/');
    }
  };

  useEffect(() => {
    window.openFuZaAuth = handleOpenAuth;
    return () => {
      delete window.openFuZaAuth;
    };
  }, []);

  // Verify active Supabase auth session & DB profile on page load
  useEffect(() => {
    async function verifySession() {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (error || !data?.user) {
          // Token is invalid, expired, or user account was deleted from Supabase Auth
          setUser(null);
          localStorage.removeItem('fuza_user');
          return;
        }

        // Verify profile exists in database
        const profile = await api.getProfile(data.user.id);
        if (profile) {
          setUser(profile);
          localStorage.setItem('fuza_user', JSON.stringify(profile));

          // Load user registered event IDs
          try {
            const regs = await api.getMyRegistrations(profile.id);
            if (Array.isArray(regs)) {
              const ids = regs.map(r => r.event_id).filter(Boolean);
              setRegisteredEventIds(ids);
            }
          } catch (e) {
            console.warn('Unable to load user registrations:', e);
          }
        } else {
          // User exists in Auth but profile was deleted from public.profiles DB
          setUser(null);
          localStorage.removeItem('fuza_user');
          await supabase.auth.signOut().catch(() => {});
        }
      } catch (err) {
        console.warn('Session verification check failed:', err);
      }
    }

    verifySession();

    // Listen to real-time auth changes (signed out, token revoked, deleted)
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      // verifySession() already handles the initial session on page load, and a token
      // refresh doesn't change who is signed in, so neither needs another profile fetch.
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') return;
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('reset');
        setShowAuthModal(true);
      }
      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        localStorage.removeItem('fuza_user');
      } else if (session?.user) {
        // SIGNED_IN also fires when the tab regains focus; skip if this user's profile is already loaded.
        if (userIdRef.current === session.user.id) return;
        const profile = await api.getProfile(session.user.id);
        if (profile) {
          setUser(profile);
          localStorage.setItem('fuza_user', JSON.stringify(profile));
        } else {
          setUser(null);
          localStorage.removeItem('fuza_user');
          await supabase.auth.signOut().catch(() => {});
        }
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleOpenPolicy = (tab) => {
    setPolicyTab(tab);
    setShowPolicyModal(true);
  };

  // Helper to extract event slug/id from current window URL
  const getEventSlugFromUrl = () => {
    const pathname = window.location.pathname;
    if (pathname.startsWith('/event/')) {
      return decodeURIComponent(pathname.replace(/^\/event\/?/, '')).trim();
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('event')) {
      return params.get('event').trim();
    }
    return null;
  };

  // Fetch initial data from backend API & resolve deep linked event
  useEffect(() => {
    captureUtmAttribution();

    async function loadData() {
      const backendEvents = await api.getEvents(true);
      if (Array.isArray(backendEvents)) {
        setEvents(backendEvents);
        localStorage.setItem('fuza_events', JSON.stringify(backendEvents));

        // Check if user entered via /event/:slug or ?event=:slug
        const targetSlug = getEventSlugFromUrl();
        if (targetSlug) {
          const matched = backendEvents.find(e => e.share_slug === targetSlug || e.id === targetSlug);
          if (matched) {
            setSelectedEvent(matched);
            setActivePage('event-detail');
          } else {
            // Not in the list (e.g. beyond the list limit): fetch just this fixture.
            await resolveRoute({ allowFetch: true });
          }
        }
      }

    }
    loadData();
  }, []);

  // Resolve /event/:slug from the local cache. EventDetailPage fetches the fresh roster
  // itself once mounted, so a network fetch here is only needed when the cache misses.
  async function resolveRoute({ allowFetch }) {
    const targetSlug = getEventSlugFromUrl();
    if (!targetSlug) return;

    const cachedEvents = localStorage.getItem('fuza_events');
    if (cachedEvents) {
      try {
        const parsed = JSON.parse(cachedEvents);
        const found = parsed.find(e => e.share_slug === targetSlug || e.id === targetSlug);
        if (found) {
          setSelectedEvent(found);
          setActivePage('event-detail');
          return;
        }
      } catch (e) {}
    }

    if (!allowFetch) return;
    try {
      const fetched = await api.getEvent(targetSlug);
      if (fetched && fetched.id) {
        setSelectedEvent(fetched);
        setActivePage('event-detail');
      }
    } catch (err) {
      console.warn('Unable to resolve share URL fixture:', err);
    }
  }

  useEffect(() => {
    // Show a cached deep-linked fixture straight away; on a cache miss, loadData() resolves it
    // once the event list arrives, so we don't fetch it here in parallel.
    resolveRoute({ allowFetch: false });

    // Listen to browser forward/back button navigation
    const handlePopState = () => {
      const targetSlug = getEventSlugFromUrl();
      if (targetSlug) {
        resolveRoute({ allowFetch: true });
      } else {
        setActivePage('browse');
        setSelectedEvent(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('fuza_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('fuza_registered_ids', JSON.stringify(registeredEventIds));
  }, [registeredEventIds]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('fuza_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('fuza_user');
    }
  }, [user]);

  const handleSelectEvent = (event) => {
    setSelectedEvent(event);
    setActivePage('event-detail');
    const slug = event.share_slug || event.id;
    if (window.location.pathname !== `/event/${slug}`) {
      window.history.pushState({ page: 'event-detail', eventId: event.id }, '', `/event/${slug}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // EventDetailPage fetches the fresh roster when it mounts, so no fetch is needed here.
  };

  const handleNavigatePage = (page) => {
    setActivePage(page);
    if (page !== 'event-detail' && window.location.pathname !== '/') {
      window.history.pushState({ page }, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJoinClick = (event) => {
    setSelectedEvent(event);
    if (!user) {
      handleOpenAuth('login');
    } else {
      setShowJoinModal(true);
    }
  };

  const handleConfirmJoin = async (event, options = {}) => {
    if (!options?.keepModalOpen) {
      setShowJoinModal(false);
    }
    
    // Add user to event participants roster
    const newParticipant = options?.participant ? {
      registration_id: options.participant.registration_id || `reg_${Math.random().toString(36).substr(2, 9)}`,
      user_id: user?.id || options.participant.user_id,
      name: options.participant.name || user?.name || user?.username || 'Player',
      username: options.participant.username || user?.username,
      display_picture_url: options.participant.display_picture_url || user?.display_picture_url,
      position: options.participant.position || user?.position || 'Midfielder',
      registered_at: options.participant.registered_at || new Date().toISOString()
    } : {
      registration_id: `reg_${Math.random().toString(36).substr(2, 9)}`,
      user_id: user.id,
      name: user.name || user.username || 'Player',
      username: user.username,
      display_picture_url: user.display_picture_url,
      position: user.position || 'Midfielder',
      registered_at: new Date().toISOString()
    };

    // Attempt backend registration call if not already claimed via VIP pass
    if (!options?.claimedVip) {
      try {
        await api.registerForEvent(event.id, user.id);
      } catch (e) {
        console.warn('Backend registration failed/mocking locally:', e);
      }
    }

    setEvents(prev => prev.map(e => {
      if (e.id === event.id) {
        const currentParticipants = e.participants || [];
        const alreadyIn = currentParticipants.some(p => p.user_id === newParticipant.user_id);
        if (alreadyIn) return e;
        return {
          ...e,
          participant_count: (e.participant_count || 0) + 1,
          participants: [...currentParticipants, newParticipant]
        };
      }
      return e;
    }));

    setRegisteredEventIds(prev => Array.from(new Set([...prev, event.id])));

    // Show receipt or refresh selected event
    setSelectedEvent(prev => {
      if (!prev) return prev;
      const currentParticipants = prev.participants || [];
      const alreadyIn = currentParticipants.some(p => p.user_id === newParticipant.user_id);
      if (alreadyIn) return prev;
      return {
        ...prev,
        participant_count: (prev.participant_count || 0) + 1,
        participants: [...currentParticipants, newParticipant]
      };
    });

    // In background, refresh fixture details to obtain actual DB record
    const slug = event.share_slug || event.id;
    api.getEvent(slug).then(fresh => {
      if (fresh && fresh.id) {
        setSelectedEvent(fresh);
        setEvents(prev => prev.map(e => e.id === fresh.id ? { ...e, ...fresh } : e));
      }
    }).catch(() => {});
  };

  const handleViewReceipt = (event) => {
    setReceiptData({
      paid_at: new Date().toISOString(),
      transaction_id: `tx_rzp_${event.id.slice(0, 8)}_${Math.random().toString(36).substr(2, 6)}`,
      amount_cents: event.cost_cents,
      currency: event.currency || 'GBP'
    });
    setSelectedEvent(event);
    setShowReceiptModal(true);
  };

  const handleUpdateProfile = async (updatedUser) => {
    const previousPicture = user?.display_picture_url;
    setUser(updatedUser);
    if (updatedUser?.id) {
      // updateProfile uploads a newly cropped photo first, so `saved` carries its storage URL
      // in place of the local data: preview.
      const saved = await api.updateProfile(updatedUser.id, updatedUser);
      if (saved) {
        setUser(prev => ({ ...prev, ...saved }));
      } else {
        console.warn('Backend updateProfile failed');
        if (updatedUser.display_picture_url?.startsWith('data:')) {
          setUser(prev => ({ ...prev, display_picture_url: previousPicture }));
        }
      }
    }
  };

  const handleLogout = () => {
    setUser(null);
    try { supabase.auth.signOut(); } catch (e) {}
    setActivePage('browse');
  };

  const handleAuthSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    closeAuthModal();
    if (authenticatedUser?.id) {
      api.getMyRegistrations(authenticatedUser.id).then(regs => {
        if (Array.isArray(regs)) {
          const ids = regs.map(r => r.event_id).filter(Boolean);
          setRegisteredEventIds(ids);
        }
      }).catch(() => {});
    }
  };

  const registeredEvents = events.filter(e => registeredEventIds.includes(e.id));

  const handleBackToBrowse = () => {
    setActivePage('browse');
    setSelectedEvent(null);
    if (window.location.pathname !== '/') {
      window.history.pushState({ page: 'browse' }, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activePage={activePage}
        setActivePage={handleNavigatePage}
        user={user}
        onLogin={handleOpenAuth}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1, paddingBottom: user ? 'calc(var(--bottom-nav-height) + var(--safe-area-bottom) + 20px)' : '40px' }}>
        {activePage === 'browse' && (
          <EventBrowsePage
            events={events}
            onSelectEvent={handleSelectEvent}
            registeredEventIds={registeredEventIds}
          />
        )}

        {activePage === 'event-detail' && (
          <EventDetailPage
            event={selectedEvent || events[0]}
            onBack={handleBackToBrowse}
            onJoinClick={handleJoinClick}
            isRegistered={selectedEvent && registeredEventIds.includes(selectedEvent.id)}
            onViewReceipt={handleViewReceipt}
            onInviteFriends={handleOpenInviteModal}
            user={user}
          />
        )}

        {activePage === 'my-events' && user && (
          <MyEventsPage
            registeredEvents={registeredEvents}
            mediaList={mediaList}
            onSelectEvent={handleSelectEvent}
            onViewReceipt={handleViewReceipt}
            onInviteFriends={handleOpenInviteModal}
            user={user}
          />
        )}

        {activePage === 'media' && user && (
          <ComingSoon
            title="Match Gallery"
            message="Photos from our fixtures are on their way. Check back soon."
          />
        )}

        {activePage === 'profile' && user && (
          <ProfilePage
            user={user}
            onUpdateProfile={handleUpdateProfile}
            onLogout={handleLogout}
            onOpenPolicy={handleOpenPolicy}
          />
        )}

        {(activePage === 'profile' || activePage === 'media' || activePage === 'my-events') && !user && (
          <div style={{ maxWidth: '540px', margin: '60px auto', padding: '40px 24px', textAlign: 'center' }} className="glass-panel">
            <div style={{ fontSize: '3rem', marginBottom: '16px' }}>⚽</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
              Sign In Required
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '24px', lineHeight: '1.5' }}>
              {activePage === 'media' 
                ? 'Please sign in or create a player account to access the match photo gallery and action shots.'
                : activePage === 'my-events'
                  ? 'Please sign in or create a player account to view your squad bookings and match receipts.'
                  : 'Please sign in or create a player account to access your player profile and emergency contact details.'}
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => handleOpenAuth('login')} className="btn-primary" style={{ padding: '12px 28px' }}>
                Sign In to FuZa
              </button>
              <button onClick={() => handleOpenAuth('signup')} className="btn-secondary" style={{ padding: '12px 28px' }}>
                Create Account
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer style={{
        padding: user ? '24px 20px calc(var(--bottom-nav-height) + var(--safe-area-bottom) + 20px) 20px' : '24px 20px',
        borderTop: '1px solid var(--border-glass)',
        color: 'var(--text-muted)',
        fontSize: '0.85rem',
        background: 'rgba(10, 14, 23, 0.95)'
      }}>
        <div style={{
          maxWidth: 'var(--container-wide)',
          margin: '0 auto',
          padding: '0 var(--page-gutter)',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '0.78rem'
        }}>
          <div style={{ color: 'var(--text-muted)' }}>
            © 2026 FuZa Football • Secured by Razorpay Merchant Gateway
          </div>

          {!user && (
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <span style={{ cursor: 'pointer', color: 'var(--pitch-neon)', textDecoration: 'underline' }} onClick={() => handleOpenPolicy('terms')}>
                Terms & Conditions
              </span>
              <span style={{ cursor: 'pointer', color: 'var(--pitch-neon)', textDecoration: 'underline' }} onClick={() => handleOpenPolicy('privacy')}>
                Privacy Policy
              </span>
              <span style={{ cursor: 'pointer', color: 'var(--pitch-neon)', textDecoration: 'underline' }} onClick={() => handleOpenPolicy('refund')}>
                Refund & Cancellation
              </span>
              <span style={{ cursor: 'pointer', color: 'var(--pitch-neon)', textDecoration: 'underline' }} onClick={() => handleOpenPolicy('contact')}>
                Contact Us
              </span>
            </div>
          )}
        </div>
      </footer>

      {/* MODALS */}
      {showAuthModal && (
        <AuthModal
          initialMode={authMode}
          onSuccess={handleAuthSuccess}
          onClose={closeAuthModal}
        />
      )}

      {showJoinModal && selectedEvent && (
        <JoinModal
          event={selectedEvent}
          user={user}
          onAuthenticate={(newUser) => setUser(newUser)}
          onConfirmJoin={handleConfirmJoin}
          onClose={() => setShowJoinModal(false)}
        />
      )}

      {showReceiptModal && selectedEvent && (
        <ReceiptModal
          receipt={receiptData}
          event={selectedEvent}
          onClose={() => setShowReceiptModal(false)}
        />
      )}

      {showPolicyModal && (
        <PolicyPages
          initialTab={policyTab}
          onClose={() => setShowPolicyModal(false)}
        />
      )}

      {showInviteModal && inviteTargetEvent && (
        <InviteModal
          event={inviteTargetEvent}
          user={user}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR (Only for authenticated users) */}
      {user && !showAuthModal && (
        <MobileBottomNav
          activePage={activePage}
          setActivePage={handleNavigatePage}
          registeredCount={registeredEvents.length}
          user={user}
          onLogin={handleOpenAuth}
        />
      )}
    </div>
  );
}
