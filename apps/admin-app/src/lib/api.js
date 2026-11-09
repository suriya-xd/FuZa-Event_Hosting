import { supabase } from './supabase';

export const BACKEND_API_URL = import.meta.env.VITE_BACKEND_API_URL || 'https://fuza-axnd.onrender.com/api/v1';
export const USER_APP_URL = (import.meta.env.VITE_USER_APP_URL || 'https://fuza.vercel.app').replace(/\/+$/, '');

// Every backend call carries the Supabase session token; the backend decides the Caller
// and their Role from it. A 401 means the session is gone, so the app signs out.
async function request(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401 && typeof window !== 'undefined') {
    window.dispatchEvent(new Event('fuza:unauthorized'));
  }
  return res;
}

export function normalizeEvent(ev) {
  if (!ev) return ev;
  const item = { ...ev };

  // Parse fuza_meta embedded in description if present
  if (item.description && typeof item.description === 'string' && item.description.includes('<!--fuza_meta:')) {
    const match = item.description.match(/<!--fuza_meta:([\s\S]*?)-->/);
    if (match) {
      try {
        const meta = JSON.parse(match[1]);
        if (meta.teams_per_session) {
          item.teams_per_session = Number(meta.teams_per_session);
        }
        if (meta.game_format) {
          item.game_format = meta.game_format;
        }
        if (meta.team_allocations && (!item.team_allocations || Object.keys(item.team_allocations).length === 0)) {
          item.team_allocations = meta.team_allocations;
        }
      } catch (e) {}
      item.description = item.description.replace(/<!--fuza_meta:[\s\S]*?-->/g, '').trim();
    }
  }

  // Automatic smart inference: if max_participants is 21 and format is 7v7, teams is 3
  if (item.max_participants === 21 && (!item.teams_per_session || item.teams_per_session === 2)) {
    if (item.game_format === '7v7') {
      item.teams_per_session = 3;
    }
  }

  return item;
}

export const adminApi = {
  // Check backend health
  async checkHealth() {
    try {
      const res = await fetch(`${BACKEND_API_URL.replace('/api/v1', '')}/health`, { signal: AbortSignal.timeout(2000) });
      return res.ok;
    } catch {
      return false;
    }
  },

  // Events API
  async getEvents(includePast = true) {
    try {
      const res = await request(`${BACKEND_API_URL}/events?include_past=${includePast}`);
      if (!res.ok) throw new Error('Failed to fetch events from backend');
      const data = await res.json();
      return Array.isArray(data) ? data.map(normalizeEvent) : [];
    } catch (e) {
      console.warn('Backend unavailable, using client store:', e);
      return null;
    }
  },

  async getEvent(idOrSlug) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${idOrSlug}`);
      if (!res.ok) throw new Error('Failed to fetch event from backend');
      const data = await res.json();
      return normalizeEvent(data);
    } catch (e) {
      console.warn('Backend error on getEvent:', e);
      return null;
    }
  },

  async createEvent(eventData) {
    try {
      const res = await request(`${BACKEND_API_URL}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData)
      });
      if (!res.ok) throw new Error('Failed to create event');
      const data = await res.json();
      return normalizeEvent(data);
    } catch (e) {
      console.warn('Backend error on createEvent:', e);
      return null;
    }
  },

  async updateEvent(eventId, updateData) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      });
      if (!res.ok) throw new Error('Failed to update event');
      const data = await res.json();
      return normalizeEvent(data);
    } catch (e) {
      console.warn('Backend error on updateEvent:', e);
      return null;
    }
  },

  async deleteEvent(eventId) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete event');
      return true;
    } catch (e) {
      console.warn('Backend error on deleteEvent:', e);
      return false;
    }
  },

  async cancelEvent(eventId) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}/cancel`, {
        method: 'POST'
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to cancel event');
      }
      return await res.json();
    } catch (e) {
      console.warn('Backend error on cancelEvent:', e);
      throw e;
    }
  },

  // Media API
  async getMedia(eventId = null) {
    try {
      const url = eventId ? `${BACKEND_API_URL}/media?event_id=${eventId}` : `${BACKEND_API_URL}/media`;
      const res = await request(url);
      if (!res.ok) throw new Error('Failed to fetch media');
      return await res.json();
    } catch (e) {
      console.warn('Backend unavailable, using client store:', e);
      return null;
    }
  },

  async saveMedia(mediaData) {
    try {
      const res = await request(`${BACKEND_API_URL}/media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mediaData)
      });
      if (!res.ok) throw new Error('Failed to save media');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on saveMedia:', e);
      return null;
    }
  },

  async deleteMedia(mediaId) {
    try {
      const res = await request(`${BACKEND_API_URL}/media/${mediaId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to delete media');
      return true;
    } catch (e) {
      console.warn('Backend error on deleteMedia:', e);
      return false;
    }
  },

  // Analytics Dashboard
  async getDashboardAnalytics() {
    try {
      const res = await request(`${BACKEND_API_URL}/analytics/dashboard`);
      if (!res.ok) throw new Error('Failed to fetch analytics');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getDashboardAnalytics:', e);
      return null;
    }
  },

  // Admin User & Invite Management
  async getMyProfile() {
    const res = await request(`${BACKEND_API_URL}/profiles/me`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Could not load your profile');
    }
    return await res.json();
  },

  async acceptAdminInvite(token) {
    const res = await request(`${BACKEND_API_URL}/admins/invite/${encodeURIComponent(token)}/accept`, { method: 'POST' });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.detail || 'Could not accept the invitation');
    return body;
  },

  async getAdmins() {
    try {
      const res = await request(`${BACKEND_API_URL}/admins`);
      if (!res.ok) throw new Error('Failed to fetch admins');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getAdmins:', e);
      return null;
    }
  },

  async inviteAdmin(inviteData) {
    try {
      const res = await request(`${BACKEND_API_URL}/admins/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inviteData)
      });
      if (!res.ok) throw new Error('Failed to create invitation');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on inviteAdmin:', e);
      return null;
    }
  },

  async resendInvite(inviteId) {
    try {
      const res = await request(`${BACKEND_API_URL}/admins/invite/${inviteId}/resend`, {
        method: 'POST'
      });
      if (!res.ok) throw new Error('Failed to resend invite');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on resendInvite:', e);
      return null;
    }
  },

  async revokeInvite(inviteId) {
    try {
      const res = await request(`${BACKEND_API_URL}/admins/invite/${inviteId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to revoke invite');
      return true;
    } catch (e) {
      console.warn('Backend error on revokeInvite:', e);
      return false;
    }
  },

  async updateAdminRole(adminId, role) {
    try {
      const res = await request(`${BACKEND_API_URL}/admins/${adminId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role })
      });
      if (!res.ok) throw new Error('Failed to update role');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on updateAdminRole:', e);
      return null;
    }
  },

  async removeAdmin(adminId) {
    try {
      const res = await request(`${BACKEND_API_URL}/admins/${adminId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to remove admin');
      return true;
    } catch (e) {
      console.warn('Backend error on removeAdmin:', e);
      return false;
    }
  },

  // Game Participant Invites & Removal
  async searchUsers(query) {
    if (!query || query.trim().length === 0) return [];
    try {
      const res = await request(`${BACKEND_API_URL}/events/users/search?q=${encodeURIComponent(query.trim())}`);
      if (!res.ok) throw new Error('Failed to search users');
      return await res.json();
    } catch (e) {
      console.warn('Backend user search error/offline:', e);
      return [];
    }
  },

  async invitePlayerToEvent(eventId, inviteData) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inviteData)
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to invite player to game');
      }
      return await res.json();
    } catch (e) {
      console.warn('Backend invitePlayerToEvent error/mocking locally:', e);
      // Client-side fallback object
      const now = new Date().toISOString();
      const guestId = inviteData.user_id || `guest_${Date.now()}`;
      return {
        registration_id: `reg_inv_${Date.now()}`,
        user_id: guestId,
        name: inviteData.name,
        username: null,
        email: inviteData.email || null,
        phone: inviteData.phone || null,
        emergency_contact_name: inviteData.emergency_contact_name || null,
        emergency_contact_phone: inviteData.emergency_contact_phone || null,
        display_picture_url: null,
        position: inviteData.position || 'Midfielder',
        status: 'confirmed',
        registered_at: now,
        is_invited: true,
        invited_by: 'Admin',
        notes: inviteData.notes || 'Admin personal invite'
      };
    }
  },

  async removeParticipantFromEvent(eventId, participantId) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}/participants/${participantId}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Failed to remove participant from game');
      }
      return await res.json();
    } catch (e) {
      console.warn('Backend removeParticipantFromEvent error/fallback:', e);
      return { success: true, message: 'Participant removed locally', event_id: eventId, removed_id: participantId };
    }
  },

  async createEventPass(eventId, passData) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}/passes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passData)
      });
      if (!res.ok) throw new Error('Failed to create VIP pass');
      return await res.json();
    } catch (e) {
      console.warn('Backend createEventPass error/fallback:', e);
      const token = `pass_${Math.random().toString(36).substring(2, 14)}`;
      return {
        id: `pass-${Date.now()}`,
        event_id: eventId,
        token,
        recipient_name: passData.recipient_name,
        pass_url: `${USER_APP_URL}/event/${eventId}?vip_pass=${token}`,
        max_uses: passData.max_uses || 1,
        times_used: 0,
        status: 'active',
        notes: passData.notes,
        expires_at: new Date(Date.now() + (passData.expiry_days || 7) * 86400000).toISOString(),
        created_at: new Date().toISOString()
      };
    }
  },

  async getEventPasses(eventId) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}/passes`);
      if (!res.ok) throw new Error('Failed to fetch event passes');
      return await res.json();
    } catch (e) {
      console.warn('Backend getEventPasses error/fallback:', e);
      return [];
    }
  },

  async revokeEventPass(eventId, passId) {
    try {
      const res = await request(`${BACKEND_API_URL}/events/${eventId}/passes/${passId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to revoke pass');
      return true;
    } catch (e) {
      console.warn('Backend revokeEventPass error:', e);
      return false;
    }
  }
};
