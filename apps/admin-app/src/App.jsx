import React, { useState, useEffect } from 'react';
import AdminNavbar from './components/AdminNavbar';
import DashboardPage from './pages/DashboardPage';
import CreateEventPage from './pages/CreateEventPage';
import MediaManagerPage from './pages/MediaManagerPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import LoginPage from './pages/LoginPage';
import { adminApi } from './lib/api';

// Initial empty state for Admin App
const INITIAL_ADMIN_EVENTS = [];
const INITIAL_ADMIN_MEDIA = [];
const INITIAL_ADMINS = [];
const INITIAL_INVITATIONS = [];

// Safe localStorage setter to prevent QuotaExceededError from crashing the app
function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`localStorage quota exceeded for key "${key}":`, err);
    // If quota exceeded, remove heavy media cache to release storage space
    if (key === 'fuza_media') {
      try { localStorage.removeItem('fuza_media'); } catch (_) {}
    }
  }
}

// Proactively clear oversized fuza_media in localStorage to free browser quota
try {
  const existingMedia = localStorage.getItem('fuza_media');
  if (existingMedia && (existingMedia.length > 200000 || existingMedia.includes('data:image'))) {
    localStorage.removeItem('fuza_media');
  }
} catch (_) {}

export default function App() {
  const [adminUser, setAdminUser] = useState(() => {
    try {
      const saved = localStorage.getItem('fuza_admin_session');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [events, setEvents] = useState(() => {
    try {
      const saved = localStorage.getItem('fuza_events');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.filter(e => e.id && !e.id.startsWith('11111111') && !e.id.startsWith('22222222') && !e.id.startsWith('33333333') && !e.id.startsWith('44444444'));
      }
    } catch (_) {}
    return INITIAL_ADMIN_EVENTS;
  });

  const [mediaList, setMediaList] = useState(() => {
    try {
      const saved = localStorage.getItem('fuza_media');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.filter(m => m.id && !m.id.startsWith('m-'));
      }
    } catch (_) {}
    return INITIAL_ADMIN_MEDIA;
  });

  const [admins, setAdmins] = useState(() => {
    try {
      const saved = localStorage.getItem('fuza_admin_users');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.filter(a => a.id && !a.id.startsWith('admin-00'));
      }
    } catch (_) {}
    return INITIAL_ADMINS;
  });

  const [invitations, setInvitations] = useState(() => {
    try {
      const saved = localStorage.getItem('fuza_admin_invitations');
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.filter(i => i.id && !i.id.startsWith('inv-001') && i.email !== 'marcus.rashford@fuza-staff.com');
      }
    } catch (_) {}
    return INITIAL_INVITATIONS;
  });

  // Load from backend API
  useEffect(() => {
    async function loadData() {
      const backendEvents = await adminApi.getEvents(true);
      if (Array.isArray(backendEvents)) {
        setEvents(backendEvents);
        safeSetItem('fuza_events', JSON.stringify(backendEvents));
      }
      const backendMedia = await adminApi.getMedia();
      if (Array.isArray(backendMedia)) {
        setMediaList(backendMedia);
        // Only cache lightweight remote URLs, not base64 blobs
        const lightweight = backendMedia.filter(m => !m.media_url?.startsWith('data:'));
        safeSetItem('fuza_media', JSON.stringify(lightweight));
      }
      const adminData = await adminApi.getAdmins();
      if (adminData) {
        if (Array.isArray(adminData.admins) && adminData.admins.length > 0) {
          setAdmins(adminData.admins);
          safeSetItem('fuza_admin_users', JSON.stringify(adminData.admins));
        }
        if (Array.isArray(adminData.invitations)) {
          setInvitations(adminData.invitations);
          safeSetItem('fuza_admin_invitations', JSON.stringify(adminData.invitations));
        }
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    safeSetItem('fuza_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    // Only cache media that does NOT have large data URLs to prevent QuotaExceededError
    const lightweightMedia = mediaList
      .filter(m => !m.media_url || !m.media_url.startsWith('data:') || m.media_url.length < 50000)
      .slice(0, 30);
    safeSetItem('fuza_media', JSON.stringify(lightweightMedia));
  }, [mediaList]);

  useEffect(() => {
    safeSetItem('fuza_admin_users', JSON.stringify(admins));
  }, [admins]);

  useEffect(() => {
    safeSetItem('fuza_admin_invitations', JSON.stringify(invitations));
  }, [invitations]);

  const handleLoginSuccess = (user) => {
    setAdminUser(user);
    safeSetItem('fuza_admin_session', JSON.stringify(user));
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

  const handleEditEvent = async (eventId, updateData) => {
    // Optimistic update
    setEvents(prev => prev.map(e => e.id === eventId ? { ...e, ...updateData } : e));
    try {
      const updated = await adminApi.updateEvent(eventId, updateData);
      if (updated) {
        setEvents(prev => prev.map(e => e.id === eventId ? { ...e, ...updated } : e));
      }
    } catch (e) {
      console.warn('Backend error on editEvent:', e);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    setEvents(prev => prev.filter(e => e.id !== eventId));
    try {
      await adminApi.deleteEvent(eventId);
    } catch (e) {
      console.warn('Backend error on deleteEvent:', e);
    }
  };

  const handleCancelEvent = async (eventId) => {
    try {
      const result = await adminApi.cancelEvent(eventId);
      // Mark event as cancelled in local state
      setEvents(prev => prev.map(e => e.id === eventId ? { ...e, is_cancelled: true } : e));
      return result;
    } catch (e) {
      console.warn('Backend error on cancelEvent:', e);
      throw e;
    }
  };

  const handleSyncEvent = (updatedEvent) => {
    if (!updatedEvent || !updatedEvent.id) return;
    setEvents(prev => prev.map(e => e.id === updatedEvent.id ? { ...e, ...updatedEvent } : e));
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

  // Admin User & Invite Handlers
  const handleInviteAdmin = async (inviteData) => {
    const res = await adminApi.inviteAdmin(inviteData);
    const newInv = res || {
      id: `inv-${Date.now()}`,
      email: inviteData.email,
      name: inviteData.name,
      role: inviteData.role,
      token: `fuza_inv_${Math.random().toString(36).substring(2, 12)}`,
      invite_url: `${typeof window !== 'undefined' ? window.location.origin : 'https://fuza.vercel.app'}/admin/join?token=fuza_inv_${Math.random().toString(36).substring(2, 12)}`,
      status: 'pending',
      invited_by_name: adminUser?.name || 'Head Organizer',
      custom_message: inviteData.custom_message,
      expires_at: new Date(Date.now() + (inviteData.expiry_days || 7) * 86400000).toISOString(),
      created_at: new Date().toISOString()
    };
    setInvitations(prev => [newInv, ...prev]);
    return newInv;
  };

  const handleResendInvite = async (inviteId) => {
    await adminApi.resendInvite(inviteId);
    setInvitations(prev => prev.map(inv => {
      if (inv.id === inviteId) {
        return {
          ...inv,
          expires_at: new Date(Date.now() + 7 * 86400000).toISOString()
        };
      }
      return inv;
    }));
  };

  const handleRevokeInvite = async (inviteId) => {
    await adminApi.revokeInvite(inviteId);
    setInvitations(prev => prev.filter(inv => inv.id !== inviteId));
  };

  const handleUpdateRole = async (adminId, newRole) => {
    await adminApi.updateAdminRole(adminId, newRole);
    setAdmins(prev => prev.map(a => (a.id === adminId ? { ...a, role: newRole } : a)));
  };

  const handleRemoveAdmin = async (adminId) => {
    await adminApi.removeAdmin(adminId);
    setAdmins(prev => prev.filter(a => a.id !== adminId));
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
            onEditEvent={handleEditEvent}
            onDeleteEvent={handleDeleteEvent}
            onCancelEvent={handleCancelEvent}
            onUpdateEvent={handleSyncEvent}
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

        {activeTab === 'users' && (
          <AdminUsersPage
            admins={admins}
            invitations={invitations}
            currentAdminUser={adminUser}
            onInviteAdmin={handleInviteAdmin}
            onResendInvite={handleResendInvite}
            onRevokeInvite={handleRevokeInvite}
            onUpdateRole={handleUpdateRole}
            onRemoveAdmin={handleRemoveAdmin}
          />
        )}
      </main>
    </div>
  );
}
