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
const INITIAL_ADMINS = [
  {
    id: 'admin-001',
    name: 'Head Organizer',
    email: 'admin@fuza.com',
    username: 'head_organizer',
    role: 'super_admin',
    display_picture_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    two_factor_enabled: true,
    status: 'active'
  },
  {
    id: 'admin-002',
    name: 'Sarah Jenkins',
    email: 'sarah.j@fuza.com',
    username: 'sarah_j',
    role: 'organizer',
    display_picture_url: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=150&q=80',
    two_factor_enabled: true,
    status: 'active'
  },
  {
    id: 'admin-003',
    name: 'David Silva',
    email: 'david.silva@fuza.com',
    username: 'david_pitch',
    role: 'media_manager',
    display_picture_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    two_factor_enabled: true,
    status: 'active'
  }
];

const INITIAL_INVITATIONS = [
  {
    id: 'inv-001',
    email: 'marcus.rashford@fuza-staff.com',
    name: 'Marcus Rashford',
    role: 'organizer',
    token: 'fuza_inv_mrc_789x4',
    invite_url: 'https://fuza.app/admin/join?token=fuza_inv_mrc_789x4',
    status: 'pending',
    invited_by_name: 'Head Organizer',
    custom_message: 'Welcome to the FuZa organizer squad!',
    expires_at: new Date(Date.now() + 5 * 86400000).toISOString(),
    created_at: new Date().toISOString()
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

  const [admins, setAdmins] = useState(() => {
    const saved = localStorage.getItem('fuza_admin_users');
    return saved ? JSON.parse(saved) : INITIAL_ADMINS;
  });

  const [invitations, setInvitations] = useState(() => {
    const saved = localStorage.getItem('fuza_admin_invitations');
    return saved ? JSON.parse(saved) : INITIAL_INVITATIONS;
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
      const adminData = await adminApi.getAdmins();
      if (adminData) {
        if (Array.isArray(adminData.admins) && adminData.admins.length > 0) {
          setAdmins(adminData.admins);
          localStorage.setItem('fuza_admin_users', JSON.stringify(adminData.admins));
        }
        if (Array.isArray(adminData.invitations)) {
          setInvitations(adminData.invitations);
          localStorage.setItem('fuza_admin_invitations', JSON.stringify(adminData.invitations));
        }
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

  useEffect(() => {
    localStorage.setItem('fuza_admin_users', JSON.stringify(admins));
  }, [admins]);

  useEffect(() => {
    localStorage.setItem('fuza_admin_invitations', JSON.stringify(invitations));
  }, [invitations]);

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
      invite_url: `https://fuza.app/admin/join?token=fuza_inv_${Math.random().toString(36).substring(2, 12)}`,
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
