export const BACKEND_API_URL = import.meta.env.VITE_BACKEND_API_URL || '/api/v1';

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
  }
};
