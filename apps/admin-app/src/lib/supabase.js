import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set for admin sign-in.');
}

export const supabase = createClient(SUPABASE_URL || 'https://missing.supabase.co', SUPABASE_ANON_KEY || 'missing');

// Role ranking mirrors the backend: user < media_manager < organizer < super_admin.
export const ROLE_RANK = { user: 0, media_manager: 1, organizer: 2, super_admin: 3 };
export const hasRole = (role, minRole) => (ROLE_RANK[role] ?? 0) >= ROLE_RANK[minRole];
