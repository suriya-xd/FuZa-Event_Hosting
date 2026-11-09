// One fallback avatar for the whole product: the robot, seeded so each player keeps their own.
// Keep this file identical in user-app and admin-app.

export function fallbackAvatar(seed) {
  return `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(seed || 'player')}`;
}

/** The player's photo, or their robot when they have none. */
export function avatarUrl(person) {
  return person?.display_picture_url || fallbackAvatar(person?.name || person?.username);
}
