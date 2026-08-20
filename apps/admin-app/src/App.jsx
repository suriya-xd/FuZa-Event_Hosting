import React, { useState, useEffect } from 'react';
import AdminNavbar from './components/AdminNavbar';
import DashboardPage from './pages/DashboardPage';
import CreateEventPage from './pages/CreateEventPage';
import MediaManagerPage from './pages/MediaManagerPage';
import AnalyticsPage from './pages/AnalyticsPage';
import LoginPage from './pages/LoginPage';
import { adminApi } from './lib/api';

// Initial empty state for Admin App
const INITIAL_ADMIN_EVENTS = [];
const INITIAL_ADMIN_MEDIA = [];

export default function App() {
  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('fuza_admin_session');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [events, setEvents] = useState(() => {
    const saved = localStorage.getItem('fuza_events');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.filter(e => e.id && !e.id.startsWith('11111111') && !e.id.startsWith('22222222') && !e.id.startsWith('33333333') && !e.id.startsWith('44444444'));
    }
    return INITIAL_ADMIN_EVENTS;
  });

  const [mediaList, setMediaList] = useState(() => {
    const saved = localStorage.getItem('fuza_media');
    if (saved) {
      const parsed = JSON.parse(saved);
      return parsed.filter(m => m.id && !m.id.startsWith('m-'));
    }
    return INITIAL_ADMIN_MEDIA;
  });

  // Load from backend API
  useEffect(() => {
    async function loadData() {
      const backendEvents = await adminApi.getEvents(true);
      if (Array.isArray(backendEvents)) {
        setEvents(backendEvents);
        localStorage.setItem('fuza_events', JSON.stringify(backendEvents));
      }
      const backendMedia = await adminApi.getMedia();
      if (Array.isArray(backendMedia)) {
        setMediaList(backendMedia);
        localStorage.setItem('fuza_media', JSON.stringify(backendMedia));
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
