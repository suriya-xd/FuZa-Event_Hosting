import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import EventBrowsePage from './pages/EventBrowsePage';
import EventDetailPage from './pages/EventDetailPage';
import MyEventsPage from './pages/MyEventsPage';
import MediaPage from './pages/MediaPage';
import ProfilePage from './pages/ProfilePage';
import JoinModal from './components/JoinModal';
import ReceiptModal from './components/ReceiptModal';
import PolicyPages from './components/PolicyPages';
import AuthModal from './components/AuthModal';
import { INITIAL_EVENTS, INITIAL_MEDIA, INITIAL_USER, api, supabase } from './lib/api';

export default function App() {
  const [activePage, setActivePage] = useState('browse');
  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('fuza_events');
    return saved ? JSON.parse(saved) : INITIAL_EVENTS;
  });
  const [mediaList, setMediaList] = useState(() => {
    const saved = localStorage.getItem('fuza_media');
    return saved ? JSON.parse(saved) : INITIAL_MEDIA;
  });
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fuza_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [registeredEventIds, setRegisteredEventIds] = useState(() => {
    const saved = localStorage.getItem('fuza_registered_ids');
    return saved ? JSON.parse(saved) : ['11111111-1111-1111-1111-111111111111', '44444444-4444-4444-4444-444444444444'];
  });

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [policyTab, setPolicyTab] = useState('terms');

  const handleOpenAuth = (mode = 'login') => {
    setAuthMode(mode);
    setShowAuthModal(true);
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
      if (event === 'SIGNED_OUT' || !session?.user) {
        setUser(null);
        localStorage.removeItem('fuza_user');
      } else if (session?.user) {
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

  // Fetch initial data from backend API with fallback
  useEffect(() => {
    async function loadData() {
      const backendEvents = await api.getEvents(true);
      if (backendEvents && backendEvents.length > 0) {
        setEvents(backendEvents);
      }
      const backendMedia = await api.getMedia();
      if (backendMedia && backendMedia.length > 0) {
        setMediaList(backendMedia);
      }
    }
    loadData();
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJoinClick = (event) => {
    setSelectedEvent(event);
    setShowJoinModal(true);
  };

  const handleConfirmJoin = async (event) => {
    setShowJoinModal(false);
    
    // Add user to event participants roster
    const newParticipant = {
      registration_id: `reg_${Math.random().toString(36).substr(2, 9)}`,
      user_id: user.id,
      name: user.name,
      username: user.username,
      display_picture_url: user.display_picture_url,
      position: user.position,
      registered_at: new Date().toISOString()
    };

    // Attempt backend registration call
    try {
      await api.registerForEvent(event.id, user.id);
    } catch (e) {
      console.warn('Backend registration failed/mocking locally:', e);
    }

    setEvents(prev => prev.map(e => {
      if (e.id === event.id) {
        const currentParticipants = e.participants || [];
        return {
          ...e,
          participant_count: (e.participant_count || 0) + 1,
          participants: [...currentParticipants, newParticipant]
        };
      }
      return e;
    }));

    setRegisteredEventIds(prev => [...prev, event.id]);

    // Show receipt or refresh selected event
    setSelectedEvent(prev => ({
      ...prev,
      participant_count: (prev.participant_count || 0) + 1,
      participants: [...(prev.participants || []), newParticipant]
    }));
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

  const handleUpdateProfile = (updatedUser) => {
    setUser(updatedUser);
  };

  const handleLogout = () => {
    setUser(null);
    try { supabase.auth.signOut(); } catch (e) {}
    setActivePage('browse');
  };

  const handleAuthSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    setShowAuthModal(false);
  };

  const registeredEvents = events.filter(e => registeredEventIds.includes(e.id));

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activePage={activePage}
        setActivePage={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onLogin={handleOpenAuth}
        onLogout={handleLogout}
      />

      <main style={{ flex: 1 }}>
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
            onBack={() => setActivePage('browse')}
            onJoinClick={handleJoinClick}
            isRegistered={selectedEvent && registeredEventIds.includes(selectedEvent.id)}
            onViewReceipt={handleViewReceipt}
            user={user}
          />
        )}

        {activePage === 'my-events' && (
          <MyEventsPage
            registeredEvents={registeredEvents}
            mediaList={mediaList}
            onSelectEvent={handleSelectEvent}
            onViewReceipt={handleViewReceipt}
          />
        )}

        {activePage === 'media' && (
          <MediaPage
            mediaList={mediaList}
            onSelectEvent={handleSelectEvent}
          />
        )}

        {activePage === 'profile' && (
          <ProfilePage
            user={user || INITIAL_USER}
            onUpdateProfile={handleUpdateProfile}
            onLogout={handleLogout}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        padding: '32px 20px 24px 20px',
        borderTop: '1px solid var(--border-glass)',
        color: 'var(--text-muted)',
        fontSize: '0.85rem',
        background: 'rgba(10, 14, 23, 0.95)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '1rem', marginBottom: '4px' }}>
                ⚽ FuZa Community Football
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Recreational match management & instant squad booking
              </div>
            </div>

            <div style={{ display: 'flex', gap: '20px', fontSize: '0.85rem' }}>
              <span style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setActivePage('browse')}>Fixtures</span>
              <span style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setActivePage('media')}>Gallery</span>
              <span style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => setActivePage('my-events')}>My Squad</span>
            </div>
          </div>

          {/* Razorpay Merchant Compliance Footer Bar */}
          <div style={{
            paddingTop: '16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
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
          </div>

        </div>
      </footer>

      {/* MODALS */}
      {showAuthModal && (
        <AuthModal
          initialMode={authMode}
          onSuccess={handleAuthSuccess}
          onClose={() => setShowAuthModal(false)}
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
    </div>
  );
}
