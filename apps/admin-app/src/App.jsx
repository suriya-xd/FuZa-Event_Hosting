import React, { useState, useEffect, useRef } from 'react';
import AdminNavbar from './components/AdminNavbar';
import DashboardPage from './pages/DashboardPage';
import CreateEventPage from './pages/CreateEventPage';
import ComingSoon from './components/ComingSoon';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import LoginPage from './pages/LoginPage';
import AcceptInvitePage from './pages/AcceptInvitePage';
import { adminApi } from './lib/api';
import { supabase, hasRole } from './lib/supabase';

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

// The old fake login stored its session here; supabase-js owns the session now.
try { localStorage.removeItem('fuza_admin_session'); } catch (_) {}

const INVITE_PATHS = ['/accept-invite', '/admin/join'];
// Tabs that display the event list.
const EVENT_TABS = ['dashboard', 'analytics'];

// Proactively clear oversized fuza_media in localStorage to free browser quota
try {
  const existingMedia = localStorage.getItem('fuza_media');
  if (existingMedia && (existingMedia.length > 200000 || existingMedia.includes('data:image'))) {
    localStorage.removeItem('fuza_media');
  }
} catch (_) {}

export default function App() {
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState(null);
  const [loginNotice, setLoginNotice] = useState('');
  const [invitePath, setInvitePath] = useState(() =>
    typeof window !== 'undefined' && INVITE_PATHS.includes(window.location.pathname)
  );
  const inviteToken = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('token') : null;

  // Session: supabase-js restores and refreshes it; we only listen.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setAuthChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession));
    const onUnauthorized = () => supabase.auth.signOut();
    window.addEventListener('fuza:unauthorized', onUnauthorized);
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener('fuza:unauthorized', onUnauthorized);
    };
  }, []);

  // Role gate: only media_manager and above may use the admin portal.
  useEffect(() => {
    if (!session) {
      setAdminUser(null);
      return;
    }
    if (invitePath) return; // the invite page accepts first, then re-checks
    let cancelled = false;
    adminApi.getMyProfile()
      .then((profile) => {
        if (cancelled) return;
        if (!hasRole(profile.role, 'media_manager')) {
          setLoginNotice("This account doesn't have admin access.");
          supabase.auth.signOut();
          return;
        }
        setLoginNotice('');
        setAdminUser({
          id: profile.id,
          name: profile.name,
          email: session.user?.email,
          role: profile.role,
          display_picture_url: profile.display_picture_url,
        });
        if (profile.role === 'media_manager') setActiveTab('media-manager');
      })
      .catch((err) => {
        if (cancelled) return;
        setLoginNotice(err.message);
        supabase.auth.signOut();
      });
    return () => { cancelled = true; };
  }, [session?.user?.id, invitePath]);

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

  // Load each dataset from the backend the first time a tab that shows it is opened,
  // rather than all at once on login. Media is paused until uploads go to Supabase Storage.
  const loadedFor = useRef({ adminId: null, events: false, admins: false });
  useEffect(() => {
    if (!adminUser) return;
    if (loadedFor.current.adminId !== adminUser.id) {
      loadedFor.current = { adminId: adminUser.id, events: false, admins: false };
    }

    if (EVENT_TABS.includes(activeTab) && !loadedFor.current.events) {
      loadedFor.current.events = true;
      adminApi.getEvents(true).then((backendEvents) => {
        if (Array.isArray(backendEvents)) {
          setEvents(backendEvents);
          safeSetItem('fuza_events', JSON.stringify(backendEvents));
        }
      });
    }

    if (activeTab === 'users' && hasRole(adminUser.role, 'super_admin') && !loadedFor.current.admins) {
      loadedFor.current.admins = true;
      adminApi.getAdmins().then((adminData) => {
        if (!adminData) return;
        if (Array.isArray(adminData.admins) && adminData.admins.length > 0) {
          setAdmins(adminData.admins);
          safeSetItem('fuza_admin_users', JSON.stringify(adminData.admins));
        }
        if (Array.isArray(adminData.invitations)) {
          setInvitations(adminData.invitations);
          safeSetItem('fuza_admin_invitations', JSON.stringify(adminData.invitations));
        }
      });
    }
  }, [adminUser?.id, activeTab]);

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

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setAdminUser(null);
  };

  const leaveInvitePage = () => {
    window.history.replaceState({}, '', '/');
    setInvitePath(false);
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
    const newInv = await adminApi.inviteAdmin(inviteData);
    if (!newInv) throw new Error('Could not create the invitation. Please try again.');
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
    const ok = await adminApi.updateAdminRole(adminId, newRole);
    if (!ok) {
      window.alert("Couldn't update that role. You can't change your own role.");
      return;
    }
    setAdmins(prev => prev.map(a => (a.id === adminId ? { ...a, role: newRole } : a)));
  };

  const handleRemoveAdmin = async (adminId) => {
    const ok = await adminApi.removeAdmin(adminId);
    if (!ok) {
      window.alert("Couldn't remove that admin. You can't remove yourself.");
      return;
    }
    setAdmins(prev => prev.filter(a => a.id !== adminId));
  };

  if (invitePath) {
    return (
      <AcceptInvitePage
        session={session}
        token={inviteToken}
        onAccepted={leaveInvitePage}
        onSignOut={() => supabase.auth.signOut()}
      />
    );
  }

  if (!authChecked || (session && !adminUser && !loginNotice)) {
    return <div style={{ minHeight: '100vh', background: 'var(--admin-bg)' }} />;
  }

  if (!adminUser) {
    return <LoginPage notice={loginNotice} />;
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
          <ComingSoon
            title="Media Uploads"
            message="Photo uploads are paused while we move them to faster image storage."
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
