// Fixture format: how many play on the pitch (game_format), how many teams, and the
// pitch layout the organizer allocates players onto.

export const GAME_FORMAT_LAYOUTS = {
  '5v5': {
    format: '5v5 Match',
    pitchLabel: '5 on Pitch',
    playerCount: 5,
    nodeSize: 48,
    slots: [
      { id: 'gk', label: 'Goalkeeper', shortPos: 'GK', x: 50, y: 90, defaultNumber: 1 },
      { id: 'def_l', label: 'Defender (L)', shortPos: 'DEF', x: 24, y: 74, defaultNumber: 3 },
      { id: 'def_r', label: 'Defender (R)', shortPos: 'DEF', x: 76, y: 74, defaultNumber: 4 },
      { id: 'mid', label: 'Midfielder', shortPos: 'MID', x: 50, y: 59, defaultNumber: 8, isCaptainDefault: true },
      { id: 'fwd', label: 'Striker', shortPos: 'FWD', x: 50, y: 44, defaultNumber: 9 }
    ],
    opponentGhostSlots: [
      { id: 'opp_mid', label: '#8', x: 50, y: 26 },
      { id: 'opp_fwd_l', label: '#9', x: 28, y: 15 },
      { id: 'opp_fwd_r', label: '#10', x: 72, y: 15 }
    ]
  },
  '7v7': {
    format: '7v7 Match',
    pitchLabel: '7 on Pitch',
    playerCount: 7,
    nodeSize: 44,
    slots: [
      { id: 'gk', label: 'Goalkeeper', shortPos: 'GK', x: 50, y: 91, defaultNumber: 1 },
      { id: 'def_l', label: 'Defender (L)', shortPos: 'DEF', x: 20, y: 73, defaultNumber: 3 },
      { id: 'def_c', label: 'Center Back', shortPos: 'DEF', x: 50, y: 73, defaultNumber: 4 },
      { id: 'def_r', label: 'Defender (R)', shortPos: 'DEF', x: 80, y: 73, defaultNumber: 2 },
      { id: 'mid_l', label: 'Midfielder (L)', shortPos: 'MID', x: 30, y: 57, defaultNumber: 7 },
      { id: 'mid_r', label: 'Midfielder (R)', shortPos: 'MID', x: 70, y: 57, defaultNumber: 8, isCaptainDefault: true },
      { id: 'fwd', label: 'Striker', shortPos: 'FWD', x: 50, y: 43, defaultNumber: 9 }
    ],
    opponentGhostSlots: [
      { id: 'opp_mid', label: '#8', x: 50, y: 24 },
      { id: 'opp_fwd_l', label: '#9', x: 28, y: 14 },
      { id: 'opp_fwd_r', label: '#10', x: 72, y: 14 },
      { id: 'opp_def_c', label: '#4', x: 50, y: 33 }
    ]
  },
  '9v9': {
    format: '9v9 Match',
    pitchLabel: '9 on Pitch',
    playerCount: 9,
    nodeSize: 40,
    slots: [
      { id: 'gk', label: 'Goalkeeper', shortPos: 'GK', x: 50, y: 91, defaultNumber: 1 },
      { id: 'def_l', label: 'Defender (L)', shortPos: 'DEF', x: 18, y: 74, defaultNumber: 3 },
      { id: 'def_c', label: 'Center Back', shortPos: 'DEF', x: 50, y: 74, defaultNumber: 4 },
      { id: 'def_r', label: 'Defender (R)', shortPos: 'DEF', x: 82, y: 74, defaultNumber: 5 },
      { id: 'mid_l', label: 'Midfielder (L)', shortPos: 'MID', x: 20, y: 58, defaultNumber: 6 },
      { id: 'mid_c', label: 'Central Mid', shortPos: 'MID', x: 50, y: 58, defaultNumber: 8, isCaptainDefault: true },
      { id: 'mid_r', label: 'Midfielder (R)', shortPos: 'MID', x: 80, y: 58, defaultNumber: 7 },
      { id: 'fwd_l', label: 'Forward (L)', shortPos: 'FWD', x: 34, y: 44, defaultNumber: 10 },
      { id: 'fwd_r', label: 'Forward (R)', shortPos: 'FWD', x: 66, y: 44, defaultNumber: 9 }
    ],
    opponentGhostSlots: [
      { id: 'opp_fwd_l', label: '#10', x: 34, y: 14 },
      { id: 'opp_fwd_r', label: '#9', x: 66, y: 14 },
      { id: 'opp_mid_c', label: '#8', x: 50, y: 24 },
      { id: 'opp_def_l', label: '#3', x: 22, y: 34 },
      { id: 'opp_def_r', label: '#5', x: 78, y: 34 }
    ]
  },
  '11v11': {
    format: '11v11 Match',
    pitchLabel: '11 on Pitch',
    playerCount: 11,
    nodeSize: 36,
    slots: [
      { id: 'gk', label: 'Goalkeeper', shortPos: 'GK', x: 50, y: 91, defaultNumber: 1 },
      { id: 'def_lb', label: 'Left Back', shortPos: 'DEF', x: 14, y: 76, defaultNumber: 3 },
      { id: 'def_cbl', label: 'Center Back (L)', shortPos: 'DEF', x: 38, y: 76, defaultNumber: 4 },
      { id: 'def_cbr', label: 'Center Back (R)', shortPos: 'DEF', x: 62, y: 76, defaultNumber: 5 },
      { id: 'def_rb', label: 'Right Back', shortPos: 'DEF', x: 86, y: 76, defaultNumber: 2 },
      { id: 'mid_l', label: 'Midfielder (L)', shortPos: 'MID', x: 24, y: 61, defaultNumber: 6 },
      { id: 'mid_c', label: 'Central Mid', shortPos: 'MID', x: 50, y: 61, defaultNumber: 8, isCaptainDefault: true },
      { id: 'mid_r', label: 'Midfielder (R)', shortPos: 'MID', x: 76, y: 61, defaultNumber: 7 },
      { id: 'fwd_lw', label: 'Left Wing', shortPos: 'FWD', x: 18, y: 45, defaultNumber: 11 },
      { id: 'fwd_st', label: 'Striker', shortPos: 'FWD', x: 50, y: 44, defaultNumber: 9 },
      { id: 'fwd_rw', label: 'Right Wing', shortPos: 'FWD', x: 82, y: 45, defaultNumber: 10 }
    ],
    opponentGhostSlots: [
      { id: 'opp_st', label: '#9', x: 50, y: 13 },
      { id: 'opp_lw', label: '#11', x: 20, y: 15 },
      { id: 'opp_rw', label: '#10', x: 80, y: 15 },
      { id: 'opp_mid', label: '#8', x: 50, y: 25 },
      { id: 'opp_cb', label: '#4', x: 50, y: 35 }
    ]
  }
};

const allocatedKeys = (allocations) =>
  Object.entries(allocations || {}).filter(([, v]) => v && v.user_id).map(([k]) => k);

// Allocation keys look like `team_<teamIdx>_<slotId>`.
const slotIdOf = (key) => key.split('_').slice(2).join('_');
const teamIdxOf = (key) => parseInt(key.split('_')[1], 10);

const layoutCovers = (formatKey, slotIds) =>
  slotIds.every(id => GAME_FORMAT_LAYOUTS[formatKey].slots.some(s => s.id === id));

/**
 * The pitch layout to render. The organizer's allocations are the ground truth: if they use
 * slots the declared format doesn't have (stale or lost metadata), rendering the declared
 * layout would silently hide those players, so pick the smallest layout that holds them all.
 */
export function resolveFormatKey(declared, allocations, maxParticipants, teamsCount) {
  const slotIds = allocatedKeys(allocations).map(slotIdOf);
  const known = declared && GAME_FORMAT_LAYOUTS[declared] ? declared : null;
  if (known && layoutCovers(known, slotIds)) return known;
  if (slotIds.length) {
    const fit = Object.keys(GAME_FORMAT_LAYOUTS).find(k => layoutCovers(k, slotIds));
    if (fit) return fit;
  }
  if (known) return known;
  const ratio = Math.floor((maxParticipants || 14) / Math.max(2, teamsCount || 2));
  if (ratio <= 5) return '5v5';
  if (ratio <= 7) return '7v7';
  if (ratio <= 9) return '9v9';
  return '11v11';
}

/** Number of teams: never fewer than the organizer actually allocated players into. */
export function resolveTeamsCount(declared, allocations) {
  const highestTeam = Math.max(-1, ...allocatedKeys(allocations).map(teamIdxOf).filter(Number.isFinite));
  return Math.max(2, Number(declared) || 2, highestTeam + 1);
}

/**
 * One-line description of how the session is played, e.g.
 * "3 teams • 7v7 on pitch • 7 players each" or "2 teams • 5v5 on pitch • 7 players each (2 subs per team)".
 */
export function describeFixtureFormat({ game_format, teams_per_session, max_participants }) {
  const teams = Math.max(2, Number(teams_per_session) || 2);
  const squad = max_participants || 14;
  const perTeam = Math.floor(squad / teams);
  const extra = squad % teams;
  const onPitch = GAME_FORMAT_LAYOUTS[game_format]?.playerCount || perTeam;
  const format = `${onPitch}v${onPitch}`;
  const perTeamText = extra > 0 ? `${perTeam}–${perTeam + 1} players each` : `${perTeam} players each`;
  const minSubs = perTeam - onPitch;
  const maxSubs = minSubs + (extra > 0 ? 1 : 0);
  const subsRange = minSubs === maxSubs ? `${maxSubs}` : `${minSubs}–${maxSubs}`;
  const subsText = maxSubs > 0 ? ` (${subsRange} sub${maxSubs > 1 ? 's' : ''} per team)` : '';
  return `${teams} teams • ${format} on pitch • ${perTeamText}${subsText}`;
}
