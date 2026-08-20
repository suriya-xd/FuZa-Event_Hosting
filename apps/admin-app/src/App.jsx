import React, { useState, useEffect } from 'react';
import AdminNavbar from './components/AdminNavbar';
import DashboardPage from './pages/DashboardPage';
import CreateEventPage from './pages/CreateEventPage';
import MediaManagerPage from './pages/MediaManagerPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LoginPage from './pages/LoginPage';
import { adminApi } from './lib/api';

// Initial Mock Seed for Admin App
const INITIAL_ADMIN_EVENTS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    title: 'Friday Night 7v7 Under the Lights',
    description: 'Competitive 7-a-side match on premium 4G turf.',
    event_date: new Date(Date.now() + 2 * 24 * 3600 * 1000 + 19 * 3600 * 1000).toISOString(),
    venue_name: 'St. George Pitch - Wembley Park',
    venue_address: 'Bridge Way, London HA9 0TH',
    cost_cents: 50000,
    currency: 'INR',
    max_participants: 14,
    share_slug: 'friday-night-7v7-wembley',
    participant_count: 11
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    title: 'Sunday Morning 8v8 Casual Cup',
    description: 'Friendly, fast-paced weekend morning kickoff.',
    event_date: new Date(Date.now() + 4 * 24 * 3600 * 1000 + 10 * 3600 * 1000).toISOString(),
    venue_name: 'Battersea Park Sports Arena',
    venue_address: 'Battersea Park, London SW11 4NJ',
    cost_cents: 35000,
    currency: 'INR',
    max_participants: 16,
    share_slug: 'sunday-morning-8v8-battersea',
    participant_count: 8
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    title: 'Midweek Champions Turf 5v5',
    description: 'High intensity 5v5 under covered floodlit caged turf.',
    event_date: new Date(Date.now() + 7 * 24 * 3600 * 1000 + 20 * 3600 * 1000).toISOString(),
    venue_name: 'Shoreditch Powerleague',
    venue_address: 'Braithwaite St, London E1 6GJ',
    cost_cents: 60000,
    currency: 'INR',
    max_participants: 10,
    share_slug: 'midweek-champions-5v5-shoreditch',
    participant_count: 10
  }
];

const INITIAL_ADMIN_MEDIA = [
  {
    id: 'm-1',
    event_id: '11111111-1111-1111-1111-111111111111',
    event_title: 'Friday Night 7v7 Under the Lights',
    media_url: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
    uploaded_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'm-2',
    event_id: '11111111-1111-1111-1111-111111111111',
    event_title: 'Friday Night 7v7 Under the Lights',
    media_url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80',
    uploaded_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString()
  }
];

export default function App() {
  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('fuza_admin_session');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('fuza_events');
    return saved ? JSON.parse(saved) : INITIAL_ADMIN_EVENTS;
  });

  const [mediaList, setMediaList] = useState(() => {
    const saved = localStorage.getItem('fuza_media');
    return saved ? JSON.parse(saved) : INITIAL_ADMIN_MEDIA;
  });

  // Load from backend API with fallback
  useEffect(() => {
    async function loadData() {
      const backendEvents = await adminApi.getEvents(true);
      if (backendEvents && backendEvents.length > 0) {
        setEvents(backendEvents);
      }
      const backendMedia = await adminApi.getMedia();
      if (backendMedia && backendMedia.length > 0) {
        setMediaList(backendMedia);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    localStorage.setItem('fuza_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('fuza_media', JSON.stringify(mediaList));
  }, [mediaList]);

  const handleLoginSuccess = (user) => {
    setAdminUser(user);
    localStorage.setItem('fuza_admin_session', JSON.stringify(user));
  };

  const handleLogout = () => {
    setAdminUser(null);
    localStorage.removeItem('fuza_admin_session');
  };

  const handleCreateEvent = async (newEvent) => {
    setEvents(prev => [newEvent, ...prev]);
    try {
      await adminApi.createEvent(newEvent);
    } catch (e) {
      console.warn('Backend event creation error/mocked:', e);
    }
  };

  const handleAddMedia = async (newMedia) => {
    const mediaArray = Array.isArray(newMedia) ? newMedia : [newMedia];
    setMediaList(prev => [...mediaArray, ...prev]);
    for (const item of mediaArray) {
      try {
        await adminApi.saveMedia(item);
      } catch (e) {
        console.warn('Backend media save error/mocked:', e);
      }
    }
  };

  const handleDeleteMedia = async (mediaId) => {
    setMediaList(prev => prev.filter(m => m.id !== mediaId));
    try {
      await adminApi.deleteMedia(mediaId);
    } catch (e) {
      console.warn('Backend error on deleteMedia:', e);
    }
  };

  if (!adminUser) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--admin-bg)', color: 'var(--text-main)' }}>
      <AdminNavbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        adminUser={adminUser}
        onLogout={handleLogout}
      />

      <main>
        {activeTab === 'dashboard' && (
          <DashboardPage
            events={events}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'create-event' && (
          <CreateEventPage
            onCreateEvent={handleCreateEvent}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'media-manager' && (
          <MediaManagerPage
            mediaList={mediaList}
            events={events}
            onAddMedia={handleAddMedia}
            onDeleteMedia={handleDeleteMedia}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsPage
            events={events}
          />
        )}
      </main>
    </div>
  );
}
