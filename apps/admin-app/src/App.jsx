import React, { useState, useEffect, useRef } from 'react';
import AdminNavbar from './components/AdminNavbar';
import DashboardPage from './pages/DashboardPage';
import CreateEventPage from './pages/CreateEventPage';
import ComingSoon from './components/ComingSoon';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import LoginPage from './pages/LoginPage';
import AcceptInvitePage from './pages/AcceptInvitePage';
import FixturePage from './pages/FixturePage';
import { matchFixturePath, navigate, usePathname } from './lib/router';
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
// Earlier versions also cached admin users, invitation tokens and organizer rosters (with
// contact details) in localStorage, where any script on the page could read them. Those
// are now kept in memory only and fetched from the backend; clear the old copies.
try {
  ['fuza_admin_session', 'fuza_admin_users', 'fuza_admin_invitations', 'fuza_events']
    .forEach((key) => localStorage.removeItem(key));
} catch (_) {}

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
  const pathname = usePathname();
  const fixtureId = matchFixturePath(pathname);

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

  // Fixture pages are for organizers and above; anyone else is sent back to their home tab.
  useEffect(() => {
    if (fixtureId && adminUser && !hasRole(adminUser.role, 'organizer')) navigate('/', { replace: true });
  }, [fixtureId, adminUser?.role]);
  const [events, setEvents] = useState(INITIAL_ADMIN_EVENTS);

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

  const [admins, setAdmins] = useState(INITIAL_ADMINS);

  const [invitations, setInvitations] = useState(INITIAL_INVITATIONS);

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
        }
      });
    }

    if (activeTab === 'users' && hasRole(adminUser.role, 'super_admin') && !loadedFor.current.admins) {
      loadedFor.current.admins = true;
      adminApi.getAdmins().then((adminData) => {
        if (!adminData) return;
        if (Array.isArray(adminData.admins) && adminData.admins.length > 0) {
          setAdmins(adminData.admins);
        }
        if (Array.isArray(adminData.invitations)) {
          setInvitations(adminData.invitations);
        }
      });
    }
  }, [adminUser?.id, activeTab]);

  useEffect(() => {
    // Only cache media that does NOT have large data URLs to prevent QuotaExceededError
    const lightweightMedia = mediaList
      .filter(m => !m.media_url || !m.media_url.startsWith('data:') || m.media_url.length < 50000)
      .slice(0, 30);
    safeSetItem('fuza_media', JSON.stringify(lightweightMedia));
  }, [mediaList]);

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

  // Edit and delete only change local state once the backend has confirmed, and throw
  // otherwise so the fixture page can say so instead of showing a change that didn't happen.
  const handleEditEvent = async (eventId, updateData) => {
    const updated = await adminApi.updateEvent(eventId, updateData);
    if (!updated) throw new Error('Could not save changes. Please try again.');
    setEvents(prev => prev.map(e => e.id === eventId ? { ...e, ...updated } : e));
    return updated;
  };

  const handleDeleteEvent = async (eventId) => {
    const ok = await adminApi.deleteEvent(eventId);
    if (!ok) throw new Error('Could not delete this fixture. Please try again.');
    setEvents(prev => prev.filter(e => e.id !== eventId));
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

  // Navbar tabs live on "/"; leaving a fixture page goes back there.
  const goToTab = (tab) => {
    if (fixtureId) navigate('/');
    setActiveTab(tab);
  };
  const canManageFixtures = hasRole(adminUser.role, 'organizer');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--admin-bg)', color: 'var(--text-main)' }}>
      <AdminNavbar
        activeTab={fixtureId ? 'dashboard' : activeTab}
        setActiveTab={goToTab}
        adminUser={adminUser}
        onLogout={handleLogout}
      />

      <main>
        {fixtureId && canManageFixtures && (
          <FixturePage
            key={fixtureId}
            eventId={fixtureId}
            initialEvent={events.find(e => e.id === fixtureId)}
            onEventChange={handleSyncEvent}
            onEditEvent={handleEditEvent}
            onCancelEvent={handleCancelEvent}
            onDeleteEvent={handleDeleteEvent}
          />
        )}

        {!fixtureId && activeTab === 'dashboard' && (
          <DashboardPage
            events={events}
            onNavigate={setActiveTab}
          />
        )}

        {!fixtureId && activeTab === 'create-event' && (
          <CreateEventPage
            onCreateEvent={handleCreateEvent}
            onNavigate={setActiveTab}
          />
        )}

        {!fixtureId && activeTab === 'media-manager' && (
          <ComingSoon
            title="Media Uploads"
            message="Photo uploads are paused while we move them to faster image storage."
          />
        )}

        {!fixtureId && activeTab === 'analytics' && (
          <AnalyticsPage
            events={events}
          />
        )}

        {!fixtureId && activeTab === 'users' && (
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
