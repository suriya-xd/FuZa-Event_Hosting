export const BACKEND_API_URL = import.meta.env.VITE_BACKEND_API_URL || '/api/v1';
export const USER_APP_URL = (import.meta.env.VITE_USER_APP_URL || 'https://fu-za-event-hosting.vercel.app').replace(/\/+$/, '');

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
      const res = await fetch(`${BACKEND_API_URL}/events?include_past=${includePast}`);
      if (!res.ok) throw new Error('Failed to fetch events from backend');
      return await res.json();
    } catch (e) {
      console.warn('Backend unavailable, using client store:', e);
      return null;
    }
  },

  async getEvent(idOrSlug) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/events/${idOrSlug}`);
      if (!res.ok) throw new Error('Failed to fetch event from backend');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getEvent:', e);
      return null;
    }
  },

  async createEvent(eventData) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData)
      });
      if (!res.ok) throw new Error('Failed to create event');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on createEvent:', e);
      return null;
    }
  },

  async updateEvent(eventId, updateData) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/events/${eventId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updateData)
      });
      if (!res.ok) throw new Error('Failed to update event');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on updateEvent:', e);
      return null;
    }
  },

  async deleteEvent(eventId) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/events/${eventId}`, {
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
      const res = await fetch(`${BACKEND_API_URL}/events/${eventId}/cancel`, {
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
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch media');
      return await res.json();
    } catch (e) {
      console.warn('Backend unavailable, using client store:', e);
      return null;
    }
  },

  async saveMedia(mediaData) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/media`, {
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
      const res = await fetch(`${BACKEND_API_URL}/media/${mediaId}`, {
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
      const res = await fetch(`${BACKEND_API_URL}/analytics/dashboard`);
      if (!res.ok) throw new Error('Failed to fetch analytics');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getDashboardAnalytics:', e);
      return null;
    }
  },

  // Admin User & Invite Management
  async getAdmins() {
    try {
      const res = await fetch(`${BACKEND_API_URL}/admins`);
      if (!res.ok) throw new Error('Failed to fetch admins');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getAdmins:', e);
      return null;
    }
  },

  async inviteAdmin(inviteData) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/admins/invite`, {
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
      const res = await fetch(`${BACKEND_API_URL}/admins/invite/${inviteId}/resend`, {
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
      const res = await fetch(`${BACKEND_API_URL}/admins/invite/${inviteId}`, {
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
      const res = await fetch(`${BACKEND_API_URL}/admins/${adminId}/role`, {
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
      const res = await fetch(`${BACKEND_API_URL}/admins/${adminId}`, {
        method: 'DELETE'
      });
      if (!res.ok) throw new Error('Failed to remove admin');
      return true;
    } catch (e) {
      console.warn('Backend error on removeAdmin:', e);
      return false;
    }
  }
};
