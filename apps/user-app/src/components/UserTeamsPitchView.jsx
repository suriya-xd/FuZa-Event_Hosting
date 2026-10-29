import React, { useState, useMemo } from 'react';
import { Shield, Users, Check, Share2, Copy, Sparkles, User, Award } from 'lucide-react';

const TEAM_PALETTES = [
  { color: '#d4f932', glow: 'rgba(212, 249, 50, 0.65)', bgActive: '#d4f932', textActive: '#0d2615', badge: '🟡', bibName: 'Volt Yellow' },
  { color: '#34d399', glow: 'rgba(52, 211, 153, 0.65)', bgActive: '#34d399', textActive: '#0d2615', badge: '🟢', bibName: 'Emerald Green' },
  { color: '#38bdf8', glow: 'rgba(56, 189, 248, 0.65)', bgActive: '#38bdf8', textActive: '#0d2615', badge: '🔵', bibName: 'Electric Blue' },
  { color: '#f87171', glow: 'rgba(248, 113, 113, 0.65)', bgActive: '#f87171', textActive: '#ffffff', badge: '🔴', bibName: 'Crimson Red' },
  { color: '#c084fc', glow: 'rgba(192, 132, 252, 0.65)', bgActive: '#c084fc', textActive: '#0d2615', badge: '🟣', bibName: 'Purple' },
  { color: '#fb923c', glow: 'rgba(251, 146, 60, 0.65)', bgActive: '#fb923c', textActive: '#0d2615', badge: '🟠', bibName: 'Orange' },
  { color: '#2dd4bf', glow: 'rgba(45, 212, 191, 0.65)', bgActive: '#2dd4bf', textActive: '#0d2615', badge: '🟢', bibName: 'Teal' },
  { color: '#fb7185', glow: 'rgba(251, 113, 133, 0.65)', bgActive: '#fb7185', textActive: '#ffffff', badge: '🔴', bibName: 'Rose' },
];

export const getTeamConfig = (index) => {
  const letter = String.fromCharCode(65 + index); // 0 -> 'A', 1 -> 'B', 2 -> 'C', ...
  const palette = TEAM_PALETTES[index % TEAM_PALETTES.length];
  return {
    id: index,
    letter,
    name: `Team ${letter}`,
    ...palette
  };
};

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

export default function UserTeamsPitchView({
  event,
  participants = [],
  teamAllocations = {},
  gameFormat,
  teamsPerSession = 2,
  currentUser = null
}) {
  const teamsCount = Math.max(2, teamsPerSession || event?.teams_per_session || 2);
  const availableTeams = useMemo(() => {
    return Array.from({ length: teamsCount }, (_, i) => getTeamConfig(i));
  }, [teamsCount]);

  // Determine active format key
  const activeFormatKey = useMemo(() => {
    const fmt = gameFormat || event?.game_format;
    if (fmt && GAME_FORMAT_LAYOUTS[fmt]) {
      return fmt;
    }
    const ratio = Math.floor((event?.max_participants || 14) / teamsCount);
    if (ratio <= 5) return '5v5';
    if (ratio <= 7) return '7v7';
    if (ratio <= 9) return '9v9';
    return '11v11';
  }, [gameFormat, event?.game_format, event?.max_participants, teamsCount]);

  const currentLayout = GAME_FORMAT_LAYOUTS[activeFormatKey] || GAME_FORMAT_LAYOUTS['5v5'];

  // Check if current user is assigned to any team
  const userAssignment = useMemo(() => {
    if (!currentUser?.id || !teamAllocations) return null;
    const currentUserId = String(currentUser.id);
    for (const [key, val] of Object.entries(teamAllocations)) {
      if (val && String(val.user_id) === currentUserId) {
        const parts = key.split('_');
        const teamIdx = parseInt(parts[1], 10);
        const slotId = parts.slice(2).join('_');
        const team = availableTeams[teamIdx] || getTeamConfig(teamIdx);
        return {
          teamIdx,
          slotId,
          number: val.number,
          is_captain: val.is_captain,
          team
        };
      }
    }
    return null;
  }, [currentUser?.id, teamAllocations, availableTeams]);

  // Default active team tab to the user's assigned team if available, otherwise 0 (Team A)
  const [activeTeamIdx, setActiveTeamIdx] = useState(() => {
    return userAssignment ? userAssignment.teamIdx : 0;
  });

  const [copiedLineup, setCopiedLineup] = useState(false);
  const activeTeam = availableTeams[activeTeamIdx] || availableTeams[0];

  // Lookup player object from participants list or create a safe display fallback
  const getPlayer = (userId, fallbackNumber) => {
    if (!userId) return null;
    const found = participants.find(p => (p.user_id && String(p.user_id) === String(userId)) || String(p.id) === String(userId));
    if (found) return found;
    return {
      user_id: userId,
      name: `Player #${fallbackNumber || 1}`,
      username: 'player',
      display_picture_url: null,
      position: 'Squad'
    };
  };

  // Count players allocated in a specific team
  const getTeamAllocatedCount = (teamIdx) => {
    let count = 0;
    if (!teamAllocations) return 0;
    Object.entries(teamAllocations).forEach(([key, val]) => {
      if (key.startsWith(`team_${teamIdx}_`) && val?.user_id) {
        count++;
      }
    });
    return count;
  };

  // Total allocated count across all teams
  const totalAllocatedCount = useMemo(() => {
    if (!teamAllocations) return 0;
    return Object.values(teamAllocations).filter(v => v && v.user_id).length;
  }, [teamAllocations]);

  // List of all assigned players for the current active team
  const activeTeamRoster = useMemo(() => {
    const list = [];
    currentLayout.slots.forEach(slot => {
      const key = `team_${activeTeamIdx}_${slot.id}`;
      const alloc = teamAllocations?.[key];
      if (alloc?.user_id) {
        const p = getPlayer(alloc.user_id, alloc.number || slot.defaultNumber);
        if (p) {
          list.push({
            slot,
            alloc,
            player: p,
            isCurrentUser: currentUser?.id && String(currentUser.id) === String(alloc.user_id)
          });
        }
      }
    });
    return list;
  }, [currentLayout, activeTeamIdx, teamAllocations, participants, currentUser?.id]);

  // Copy lineup text for sharing on WhatsApp
  const handleCopyLineup = () => {
    let text = `⚽ MATCH LINEUP: ${event?.title || 'FuZa Fixture'}\n`;
    text += `🏟️ Format: ${currentLayout.format} (${currentLayout.pitchLabel})\n\n`;

    availableTeams.forEach((t) => {
      text += `${t.badge} ${t.name.toUpperCase()} (${t.bibName}):\n`;
      let count = 0;
      currentLayout.slots.forEach(slot => {
        const key = `team_${t.id}_${slot.id}`;
        const alloc = teamAllocations?.[key];
        if (alloc?.user_id) {
          const p = getPlayer(alloc.user_id, alloc.number || slot.defaultNumber);
          if (p) {
            count++;
            text += `  • #${alloc.number || slot.defaultNumber} ${p.name}${alloc.is_captain ? ' [C]' : ''}\n`;
          }
        }
      });
      if (count === 0) text += `  (No players allocated yet)\n`;
      text += '\n';
    });

    navigator.clipboard.writeText(text.trim());
    setCopiedLineup(true);
    setTimeout(() => setCopiedLineup(false), 2200);
  };

  const nodeSize = currentLayout.nodeSize || 50;

  // Empty state if admin has not assigned any players yet
  if (totalAllocatedCount === 0) {
    return (
      <div style={{
        padding: '36px 20px',
        textAlign: 'center',
        background: 'rgba(9, 28, 16, 0.65)',
        borderRadius: '16px',
        border: '1px dashed rgba(52, 211, 153, 0.3)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '12px'
      }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          background: 'rgba(52, 211, 153, 0.12)',
          border: '1.5px solid rgba(52, 211, 153, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#34d399'
        }}>
          <Shield size={28} />
        </div>
        <h4 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
          Teams Not Assigned Yet
        </h4>
        <p style={{
          fontSize: '0.88rem',
          color: 'var(--text-secondary)',
          maxWidth: '480px',
          lineHeight: '1.5',
          margin: 0
        }}>
          The fixture host will balance the squads into <strong>Team A</strong>, <strong>Team B</strong>, etc. and announce the tactical formation closer to match kickoff.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Current User Assignment Banner (Personalized callout) */}
      {userAssignment && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(236, 199, 46, 0.15) 0%, rgba(26, 69, 38, 0.4) 100%)',
          border: '1px solid rgba(236, 199, 46, 0.45)',
          borderRadius: '14px',
          padding: '12px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.25)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: userAssignment.team.color,
              color: userAssignment.team.textActive,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: '1rem',
              boxShadow: `0 0 12px ${userAssignment.team.glow}`
            }}>
              #{userAssignment.number || 8}
            </div>
            <div>
              <div style={{ fontSize: '0.94rem', fontWeight: 800, color: '#ffffff' }}>
                You are in <span style={{ color: userAssignment.team.color }}>{userAssignment.team.name}</span>
                {userAssignment.is_captain && ' (Captain)'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 600 }}>
                {userAssignment.team.bibName} • Pitch Assignment Confirmed
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTeamIdx(userAssignment.teamIdx)}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              background: activeTeamIdx === userAssignment.teamIdx ? userAssignment.team.color : 'rgba(255, 255, 255, 0.08)',
              color: activeTeamIdx === userAssignment.teamIdx ? userAssignment.team.textActive : '#ffffff',
              border: `1px solid ${userAssignment.team.color}`,
              fontSize: '0.8rem',
              fontWeight: 800,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            {activeTeamIdx === userAssignment.teamIdx ? 'Viewing Your Team' : 'View Your Team'}
          </button>
        </div>
      )}

      {/* Main Pitch Card Container */}
      <div style={{
        background: 'linear-gradient(180deg, #091c10 0%, #05130a 100%)',
        border: '1px solid rgba(52, 211, 153, 0.3)',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.7)'
      }}>
        {/* Top Control Bar with Format Badge & Team Tabs */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '14px 18px',
          background: 'rgba(5, 20, 11, 0.95)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
        }}>
          {/* Game Format Pill */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{
              background: 'rgba(56, 189, 248, 0.15)',
              border: '1.5px solid rgba(56, 189, 248, 0.45)',
              color: '#38bdf8',
              fontSize: '0.84rem',
              fontWeight: 900,
              padding: '6px 14px',
              borderRadius: '9px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              letterSpacing: '0.02em',
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.2)'
            }}>
              <Shield size={15} />
              <span>{currentLayout.format}</span>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.7)', fontWeight: 700 }}>
              {currentLayout.pitchLabel}
            </span>
          </div>

          {/* Team Switcher Tabs (Team A, Team B, Team C, etc.) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {availableTeams.map((t, idx) => {
              const isActive = activeTeamIdx === idx;
              const count = getTeamAllocatedCount(idx);
              const isUserTeam = userAssignment?.teamIdx === idx;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTeamIdx(idx)}
                  style={{
                    padding: '7px 16px',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    background: isActive ? t.bgActive : 'rgba(16, 38, 23, 0.85)',
                    color: isActive ? t.textActive : 'rgba(255, 255, 255, 0.85)',
                    border: isActive ? `1.5px solid ${t.color}` : '1px solid rgba(255, 255, 255, 0.14)',
                    boxShadow: isActive ? `0 0 14px ${t.glow}` : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    transition: 'all 0.18s ease',
                    position: 'relative'
                  }}
                >
                  <span>{t.name}</span>
                  <span style={{
                    fontSize: '0.74rem',
                    fontWeight: 800,
                    opacity: isActive ? 0.9 : 0.65
                  }}>
                    ({count})
                  </span>
                  {isUserTeam && (
                    <span style={{
                      position: 'absolute',
                      top: '-5px',
                      right: '-5px',
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      background: '#ECC72E',
                      boxShadow: '0 0 6px #ECC72E'
                    }} title="Your Team" />
                  )}
                </button>
              );
            })}

            {/* Copy Lineup Button */}
            <button
              type="button"
              onClick={handleCopyLineup}
              style={{
                padding: '7px 12px',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.16)',
                color: copiedLineup ? '#4ade80' : 'rgba(255, 255, 255, 0.85)',
                fontSize: '0.8rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              title="Copy match lineups to clipboard"
            >
              {copiedLineup ? <Check size={14} /> : <Share2 size={14} />}
              <span>{copiedLineup ? 'Copied!' : 'Share Lineup'}</span>
            </button>
          </div>
        </div>

        {/* Tactical Pitch Surface */}
        <div style={{ padding: '16px 12px 20px', display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: '470px',
              aspectRatio: '0.64',
              background: 'radial-gradient(ellipse at 50% 30%, #11361c 0%, #07190c 100%)',
              borderRadius: '20px',
              border: '2px solid rgba(52, 211, 153, 0.28)',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7), inset 0 0 40px rgba(0, 0, 0, 0.5)',
              overflow: 'hidden',
              userSelect: 'none'
            }}
          >
            {/* SVG Turf Lines */}
            <svg
              viewBox="0 0 100 150"
              preserveAspectRatio="none"
              style={{
                position: 'absolute',
                inset: '10px',
                width: 'calc(100% - 20px)',
                height: 'calc(100% - 20px)',
                pointerEvents: 'none'
              }}
            >
              {/* Outer boundary */}
              <rect x="0" y="0" width="100" height="150" rx="8" ry="8" fill="none" stroke="rgba(52, 211, 153, 0.25)" strokeWidth="1.2" />

              {/* Halfway Line */}
              <line x1="0" y1="75" x2="100" y2="75" stroke="rgba(52, 211, 153, 0.25)" strokeWidth="1.2" />

              {/* Center Circle */}
              <circle cx="50" cy="75" r="16" fill="none" stroke="rgba(52, 211, 153, 0.25)" strokeWidth="1.2" />
              <circle cx="50" cy="75" r="1.5" fill="rgba(52, 211, 153, 0.5)" />

              {/* Bottom Penalty Box */}
              <rect x="22" y="118" width="56" height="32" fill="none" stroke="rgba(52, 211, 153, 0.22)" strokeWidth="1.2" />
              {/* Bottom Goal Area */}
              <rect x="34" y="136" width="32" height="14" fill="none" stroke="rgba(52, 211, 153, 0.22)" strokeWidth="1.2" />
              {/* Bottom Penalty Spot */}
              <circle cx="50" cy="128" r="1.2" fill="rgba(52, 211, 153, 0.45)" />

              {/* Top Penalty Box */}
              <rect x="22" y="0" width="56" height="32" fill="none" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1.2" />
              {/* Top Goal Area */}
              <rect x="34" y="0" width="32" height="14" fill="none" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1.2" />
              {/* Top Penalty Spot */}
              <circle cx="50" cy="22" r="1.2" fill="rgba(52, 211, 153, 0.4)" />

              {/* Corner Arcs */}
              <path d="M 0,6 A 6,6 0 0,0 6,0" fill="none" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1" />
              <path d="M 94,0 A 6,6 0 0,0 100,6" fill="none" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1" />
              <path d="M 0,144 A 6,6 0 0,1 6,150" fill="none" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1" />
              <path d="M 94,150 A 6,6 0 0,1 100,144" fill="none" stroke="rgba(52, 211, 153, 0.2)" strokeWidth="1" />
            </svg>

            {/* Ghosted Opponent Slots on Top Half */}
            {currentLayout.opponentGhostSlots?.map(opp => (
              <div
                key={opp.id}
                style={{
                  position: 'absolute',
                  left: `${opp.x}%`,
                  top: `${opp.y}%`,
                  transform: 'translate(-50%, -50%)',
                  width: `${nodeSize - 10}px`,
                  height: `${nodeSize - 10}px`,
                  borderRadius: '50%',
                  background: 'rgba(52, 211, 153, 0.04)',
                  border: '1.5px dashed rgba(52, 211, 153, 0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'rgba(52, 211, 153, 0.65)',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  pointerEvents: 'none'
                }}
              >
                {opp.label}
              </div>
            ))}

            {/* Active Team Player Slots */}
            {currentLayout.slots.map(slot => {
              const key = `team_${activeTeamIdx}_${slot.id}`;
              const alloc = teamAllocations?.[key];
              const player = alloc?.user_id ? getPlayer(alloc.user_id, alloc.number || slot.defaultNumber) : null;
              const isCurrentUser = currentUser?.id && String(currentUser.id) === String(alloc?.user_id);

              if (player) {
                const isCaptain = alloc.is_captain;
                return (
                  <div
                    key={slot.id}
                    style={{
                      position: 'absolute',
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: 'translate(-50%, -50%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      zIndex: 10,
                      transition: 'transform 0.18s ease'
                    }}
                  >
                    {/* Glowing Avatar */}
                    <div style={{ position: 'relative' }}>
                      {/* You Indicator */}
                      {isCurrentUser && (
                        <div style={{
                          position: 'absolute',
                          top: '-16px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          background: '#ECC72E',
                          color: '#0d2615',
                          fontSize: '0.62rem',
                          fontWeight: 900,
                          padding: '1px 6px',
                          borderRadius: '6px',
                          boxShadow: '0 2px 8px rgba(236, 199, 46, 0.8)',
                          whiteSpace: 'nowrap',
                          zIndex: 20
                        }}>
                          YOU
                        </div>
                      )}

                      <div
                        style={{
                          width: `${nodeSize}px`,
                          height: `${nodeSize}px`,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          background: '#0d2615',
                          border: isCurrentUser 
                            ? '3px solid #ECC72E' 
                            : isCaptain 
                              ? '2.5px solid #ECC72E' 
                              : `2.5px solid ${activeTeam.color}`,
                          boxShadow: isCurrentUser
                            ? '0 0 20px rgba(236, 199, 46, 0.9), 0 4px 10px rgba(0, 0, 0, 0.6)'
                            : isCaptain
                              ? '0 0 16px rgba(236, 199, 46, 0.8), 0 4px 10px rgba(0, 0, 0, 0.6)'
                              : `0 0 14px ${activeTeam.glow}, 0 4px 10px rgba(0, 0, 0, 0.6)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <img
                          src={player.display_picture_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.name}`}
                          alt={player.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                      </div>

                      {/* Captain 'C' Badge */}
                      {isCaptain && (
                        <div style={{
                          position: 'absolute',
                          top: '-4px',
                          left: '-4px',
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          background: '#ECC72E',
                          color: '#0d2615',
                          fontWeight: 900,
                          fontSize: '0.65rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
                          border: '1.5px solid #0d2615'
                        }}>
                          C
                        </div>
                      )}

                      {/* Jersey Number Pill */}
                      <div style={{
                        position: 'absolute',
                        bottom: '-3px',
                        right: '-3px',
                        padding: '1px 5px',
                        borderRadius: '6px',
                        background: '#0d2615',
                        border: `1.5px solid ${activeTeam.color}`,
                        color: activeTeam.color,
                        fontWeight: 900,
                        fontSize: '0.65rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.6)'
                      }}>
                        #{alloc.number || slot.defaultNumber}
                      </div>
                    </div>

                    {/* Name Only (no ratings, tags, or position names) */}
                    <div style={{
                      marginTop: '4px',
                      fontSize: nodeSize < 45 ? '0.74rem' : '0.84rem',
                      fontWeight: 800,
                      color: isCurrentUser ? '#ECC72E' : '#ffffff',
                      textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                      whiteSpace: 'nowrap',
                      letterSpacing: '-0.01em'
                    }}>
                      {player.name}
                    </div>
                  </div>
                );
              }

              // Subtle Vacant Slot Placeholder (Read-only for players)
              return (
                <div
                  key={slot.id}
                  style={{
                    position: 'absolute',
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    transform: 'translate(-50%, -50%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    zIndex: 10,
                    opacity: 0.65
                  }}
                >
                  <div
                    style={{
                      width: `${nodeSize - 4}px`,
                      height: `${nodeSize - 4}px`,
                      borderRadius: '50%',
                      background: 'rgba(0, 0, 0, 0.35)',
                      border: '1.5px dashed rgba(255, 255, 255, 0.25)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'rgba(255, 255, 255, 0.5)',
                      fontSize: '0.78rem',
                      fontWeight: 700
                    }}
                  >
                    #{slot.defaultNumber}
                  </div>
                  <div style={{
                    marginTop: '3px',
                    fontSize: '0.65rem',
                    color: 'rgba(255, 255, 255, 0.45)',
                    fontWeight: 700
                  }}>
                    Open
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Team Roster List Card */}
      <div style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border-glass)',
        borderRadius: '16px',
        padding: '20px',
        boxShadow: '0 4px 16px rgba(0, 0, 0, 0.2)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          paddingBottom: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.2rem' }}>{activeTeam.badge}</span>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {activeTeam.name} Roster
            </h4>
            <span style={{
              fontSize: '0.75rem',
              fontWeight: 800,
              background: 'rgba(255, 255, 255, 0.08)',
              padding: '2px 8px',
              borderRadius: '6px',
              color: 'var(--text-secondary)'
            }}>
              {activeTeamRoster.length} Players
            </span>
          </div>

          <div style={{
            fontSize: '0.8rem',
            color: activeTeam.color,
            fontWeight: 800
          }}>
            Bib: {activeTeam.bibName}
          </div>
        </div>

        {/* Players List Grid */}
        {activeTeamRoster.length > 0 ? (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))',
            gap: '10px'
          }}>
            {activeTeamRoster.map(({ slot, alloc, player, isCurrentUser }) => (
              <div
                key={slot.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: isCurrentUser ? 'rgba(236, 199, 46, 0.12)' : 'var(--bg-subtle)',
                  border: isCurrentUser ? '1.5px solid var(--accent-gold)' : '1px solid var(--border-glass)',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)'
                }}
              >
                {/* Avatar */}
                <div style={{ position: 'relative' }}>
                  <img
                    src={player.display_picture_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.name}`}
                    alt={player.name}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '10px',
                      objectFit: 'cover',
                      border: isCurrentUser ? '2px solid #ECC72E' : `1.5px solid ${activeTeam.color}`
                    }}
                  />
                  <div style={{
                    position: 'absolute',
                    bottom: '-4px',
                    right: '-4px',
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: activeTeam.color,
                    color: activeTeam.textActive,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.65rem',
                    fontWeight: 900
                  }}>
                    {alloc.number || slot.defaultNumber}
                  </div>
                </div>

                {/* Player Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{
                      fontSize: '0.9rem',
                      fontWeight: 700,
                      color: isCurrentUser ? 'var(--accent-gold)' : 'var(--text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {player.name}
                    </span>
                    {alloc.is_captain && (
                      <span style={{
                        fontSize: '0.65rem',
                        fontWeight: 900,
                        background: '#ECC72E',
                        color: '#0d2615',
                        padding: '1px 4px',
                        borderRadius: '4px'
                      }}>
                        C
                      </span>
                    )}
                  </div>

                  <div style={{
                    fontSize: '0.74rem',
                    color: 'var(--text-muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    @{player.username || 'player'}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      color: 'var(--text-secondary)',
                      textTransform: 'uppercase'
                    }}>
                      {slot.shortPos}
                    </span>
                    {isCurrentUser && (
                      <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 800,
                        color: '#ECC72E',
                        background: 'rgba(236, 199, 46, 0.2)',
                        padding: '1px 5px',
                        borderRadius: '4px'
                      }}>
                        YOU
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', textAlign: 'center', padding: '16px' }}>
            No players currently assigned to {activeTeam.name}.
          </div>
        )}
      </div>
    </div>
  );
}
