import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://demo.supabase.co';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'demo-anon-key';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const BACKEND_API_URL = import.meta.env.VITE_BACKEND_API_URL || '/api/v1';

// Initial Mock Player Session for fallback
export const INITIAL_USER = {
  id: 'f7829a1b-3c4d-4e6f-8a8b-9c0d1e2f3a4b',
  email: 'alex.striker@fuza.com',
  name: 'Alex Morgan',
  username: 'alex_striker9',
  display_picture_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
  position: 'Forward',
  emergency_contact_name: 'Sarah Morgan',
  emergency_contact_phone: '+44 7911 123456'
};

// Initial Mock Fixtures Data
export const INITIAL_EVENTS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    title: 'Friday Night 7v7 Under the Lights',
    description: 'Competitive 7-a-side match on premium 4G turf. Bibs, professional match balls, and water provided. Please arrive 15 minutes prior for warmups and team balancing.',
    event_date: new Date(Date.now() + 2 * 24 * 3600 * 1000 + 19 * 3600 * 1000).toISOString(),
    venue_name: 'St. George Pitch - Wembley Park',
    venue_address: 'Bridge Way, London HA9 0TH',
    venue_maps_url: 'https://maps.google.com/?q=Wembley+Park+London',
    cost_cents: 5000,
    currency: 'INR',
    max_participants: 14,
    share_slug: 'friday-night-7v7-wembley',
    participant_count: 11,
    is_full: false,
    participants: [
      {
        registration_id: 'reg-01',
        user_id: 'u-1',
        name: 'David Beckham',
        username: 'becks_7',
        display_picture_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        position: 'Midfielder',
        registered_at: new Date(Date.now() - 36 * 3600 * 1000).toISOString()
      },
      {
        registration_id: 'reg-02',
        user_id: 'u-2',
        name: 'Marcus Rashford',
        username: 'mrashford10',
        display_picture_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        position: 'Forward',
        registered_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
      },
      {
        registration_id: 'reg-03',
        user_id: 'u-3',
        name: 'Virgil Van Dijk',
        username: 'vvd_colossus',
        display_picture_url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
        position: 'Defender',
        registered_at: new Date(Date.now() - 18 * 3600 * 1000).toISOString()
      },
      {
        registration_id: 'reg-04',
        user_id: 'u-4',
        name: 'Alisson Becker',
        username: 'alisson_gk',
        display_picture_url: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=200&q=80',
        position: 'Goalkeeper',
        registered_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
      },
      {
        registration_id: 'reg-05',
        user_id: 'u-5',
        name: 'Kevin De Bruyne',
        username: 'kdb_assist',
        display_picture_url: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
        position: 'Midfielder',
        registered_at: new Date(Date.now() - 10 * 3600 * 1000).toISOString()
      }
    ]
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    title: 'Sunday Morning 8v8 Casual Cup',
    description: 'Friendly, fast-paced weekend morning kickoff. Perfect for all skill levels looking for regular game time, fitness, and team camaraderie.',
    event_date: new Date(Date.now() + 4 * 24 * 3600 * 1000 + 10 * 3600 * 1000).toISOString(),
    venue_name: 'Battersea Park Sports Arena',
    venue_address: 'Battersea Park, London SW11 4NJ',
    venue_maps_url: 'https://maps.google.com/?q=Battersea+Park+London',
    cost_cents: 3500,
    currency: 'INR',
    max_participants: 16,
    share_slug: 'sunday-morning-8v8-battersea',
    participant_count: 8,
    is_full: false,
    participants: []
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    title: 'Midweek Champions Turf 5v5',
    description: 'High intensity 5v5 under covered floodlit caged turf. Fast transitions, high goals, and short rotation benches.',
    event_date: new Date(Date.now() + 7 * 24 * 3600 * 1000 + 20 * 3600 * 1000).toISOString(),
    venue_name: 'Shoreditch Powerleague',
    venue_address: 'Braithwaite St, London E1 6GJ',
    venue_maps_url: 'https://maps.google.com/?q=Shoreditch+Powerleague',
    cost_cents: 6000,
    currency: 'INR',
    max_participants: 10,
    share_slug: 'midweek-champions-5v5-shoreditch',
    participant_count: 10,
    is_full: true,
    participants: []
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    title: "Last Week's London Derby 7v7",
    description: 'Past event with match photo highlights. Great turnout and fierce competition!',
    event_date: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
    venue_name: 'St. George Pitch - Wembley Park',
    venue_address: 'Bridge Way, London HA9 0TH',
    venue_maps_url: 'https://maps.google.com/?q=Wembley+Park+London',
    cost_cents: 5000,
    currency: 'INR',
    max_participants: 14,
    share_slug: 'past-london-derby-7v7',
    participant_count: 14,
    is_full: true,
    participants: []
  }
];

export const INITIAL_MEDIA = [
  {
    id: 'm-1',
    event_id: '44444444-4444-4444-4444-444444444444',
    event_title: "Last Week's London Derby 7v7",
    media_url: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
    caption: 'Curled into the top corner in the 42nd minute! ⚽🔥',
    uploaded_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'm-2',
    event_id: '44444444-4444-4444-4444-444444444444',
    event_title: "Last Week's London Derby 7v7",
    media_url: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80',
    caption: 'Post-match squad photo under the floodlights.',
    uploaded_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'm-3',
    event_id: '44444444-4444-4444-4444-444444444444',
    event_title: "Last Week's London Derby 7v7",
    media_url: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=1200&q=80',
    caption: 'Stunning fingertip save to preserve the clean sheet.',
    uploaded_at: new Date(Date.now() - 4 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 'm-4',
    event_id: null,
    event_title: 'Summer League Warmup',
    media_url: 'https://images.unsplash.com/photo-1529900245534-47fbfb57835a?auto=format&fit=crop&w=1200&q=80',
    caption: 'Golden hour rondo drill before kickoff.',
    uploaded_at: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString()
  }
];

// ==========================================
// BACKEND API CLIENT CALLS
// ==========================================

export const api = {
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
      if (!res.ok) throw new Error('Failed to fetch event');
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

  // Registrations API
  async registerForEvent(eventId, userId) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/registrations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId
        },
        body: JSON.stringify({ event_id: eventId })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || 'Registration failed');
      }
      return await res.json();
    } catch (e) {
      console.warn('Backend error on registration:', e);
      throw e;
    }
  },

  async getMyRegistrations(userId) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/registrations/my`, {
        headers: { 'x-user-id': userId }
      });
      if (!res.ok) throw new Error('Failed to fetch registrations');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getMyRegistrations:', e);
      return null;
    }
  },

  // Payments & Razorpay API
  async createOrder(eventId, userId, userEmail) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/payments/create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
          'x-user-email': userEmail
        },
        body: JSON.stringify({ event_id: eventId })
      });
      if (!res.ok) throw new Error('Failed to create Razorpay order');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on createOrder:', e);
      return null;
    }
  },

  async verifyPayment(paymentPayload, userId) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/payments/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId
        },
        body: JSON.stringify(paymentPayload)
      });
      if (!res.ok) throw new Error('Failed to verify Razorpay payment');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on verifyPayment:', e);
      return null;
    }
  },

  async getReceipt(registrationId) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/payments/receipt/${registrationId}`);
      if (!res.ok) throw new Error('Failed to fetch receipt');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getReceipt:', e);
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

  // Profile API
  async getProfile(userId) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/profiles/me`, {
        headers: { 'x-user-id': userId }
      });
      if (!res.ok) throw new Error('Failed to fetch profile');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on getProfile:', e);
      return null;
    }
  },

  async updateProfile(userId, profileData) {
    try {
      const res = await fetch(`${BACKEND_API_URL}/profiles/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId
        },
        body: JSON.stringify(profileData)
      });
      if (!res.ok) throw new Error('Failed to update profile');
      return await res.json();
    } catch (e) {
      console.warn('Backend error on updateProfile:', e);
      return null;
    }
  },

  // Analytics API (for Admin)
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
