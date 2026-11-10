import React, { useState, useMemo, useEffect } from 'react';
import { avatarUrl } from '../lib/avatar';
import {
  Plus,
  Users,
  Shield,
  Star,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  UserCheck,
  X,
  Shuffle,
  ChevronDown,
  UserPlus,
  AlertCircle,
  Loader2
} from 'lucide-react';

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

// Helper to filter out any legacy demo player allocations
const cleanAllocations = (allocObj) => {
  if (!allocObj) return {};
  const cleaned = {};
  Object.entries(allocObj).forEach(([key, val]) => {
    if (val && val.user_id && !val.user_id.startsWith('usr-demo-')) {
      cleaned[key] = val;
    }
  });
  return cleaned;
};

// Order-independent fingerprint of an allocations map, to detect unsaved changes.
const stableKey = (alloc) => JSON.stringify(
  Object.keys(alloc || {}).sort().map((k) => [k, alloc[k]?.user_id, alloc[k]?.number, !!alloc[k]?.is_captain, alloc[k]?.role_tag || null])
);

export default function TacticalPitchAllocation({
  event,
  onSaveAllocations,
  onUpdateEvent
}) {
  const teamsCount = Math.max(2, event?.teams_per_session || 2);
  const availableTeams = useMemo(() => {
    return Array.from({ length: teamsCount }, (_, i) => getTeamConfig(i));
  }, [teamsCount]);

  const [activeTeamIdx, setActiveTeamIdx] = useState(0);

  // Automatically adapt layout from event.game_format (or infer from participants / teams)
  const activeFormatKey = useMemo(() => {
    if (event?.game_format && GAME_FORMAT_LAYOUTS[event.game_format]) {
      return event.game_format;
    }
    const ratio = Math.floor((event?.max_participants || 14) / teamsCount);
    if (ratio <= 5) return '5v5';
    if (ratio <= 7) return '7v7';
    if (ratio <= 9) return '9v9';
    return '11v11';
  }, [event?.game_format, event?.max_participants, teamsCount]);

  const currentLayout = GAME_FORMAT_LAYOUTS[activeFormatKey] || GAME_FORMAT_LAYOUTS['5v5'];
  const activeTeam = availableTeams[activeTeamIdx] || availableTeams[0];

  // Registered participants (strictly from real event registrations)
  const [roster, setRoster] = useState(() => {
    return Array.isArray(event?.participants) ? event.participants : [];
  });

  useEffect(() => {
    if (Array.isArray(event?.participants)) {
      setRoster(prev => {
        // Keep any manually added walk-in guests while updating registered participants
        const guests = prev.filter(p => p.user_id && p.user_id.startsWith('guest_'));
        const regIds = new Set(event.participants.map(p => p.user_id));
        const nonDuplicateGuests = guests.filter(g => !regIds.has(g.user_id));
        return [...event.participants, ...nonDuplicateGuests];
      });
    }
  }, [event?.participants]);

  // Current allocations: { [`team_${teamIdx}_${slotId}`]: { user_id, number, is_captain, role_tag } }
  const [allocations, setAllocations] = useState(() => {
    return cleanAllocations(event?.team_allocations);
  });

  useEffect(() => {
    if (event?.team_allocations) {
      setAllocations(cleanAllocations(event.team_allocations));
    }
  }, [event?.team_allocations]);

  // Save status: compare what's on screen with what the server last confirmed.
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | error
  const [saveError, setSaveError] = useState('');
  const savedSignature = useMemo(() => stableKey(cleanAllocations(event?.team_allocations)), [event?.team_allocations]);
  const isDirty = stableKey(allocations) !== savedSignature;
  useEffect(() => {
    if (isDirty && saveState === 'saved') setSaveState('idle');
  }, [isDirty]);

  const [activeModalSlot, setActiveModalSlot] = useState(null); // for assigning player to vacant slot
  const [activeEditPlayer, setActiveEditPlayer] = useState(null); // for editing assigned player
  const [notice, setNotice] = useState(null);

  // Map of allocated user_ids across all teams: { [userId]: { teamIdx, slotId } }
  const allocatedUserMap = useMemo(() => {
    const map = {};
    Object.entries(allocations).forEach(([key, val]) => {
      if (val && val.user_id) {
        const parts = key.split('_'); // 'team', '0', 'gk'
        const teamIdx = parseInt(parts[1], 10);
        const slotId = parts.slice(2).join('_');
        map[val.user_id] = { teamIdx, slotId, key };
      }
    });
    return map;
  }, [allocations]);

  // Unassigned players list
  const unassignedPlayers = useMemo(() => {
    return roster.filter(p => !allocatedUserMap[p.user_id]);
  }, [roster, allocatedUserMap]);

  // Find player object by user_id
  const getPlayer = (userId) => {
    return roster.find(p => p.user_id === userId) || null;
  };

  const getTeamAllocatedCount = (teamIdx) => {
    let count = 0;
    Object.entries(allocations).forEach(([key, val]) => {
      if (key.startsWith(`team_${teamIdx}_`) && val?.user_id) {
        count++;
      }
    });
    return count;
  };

  // Assign player to slot
  const handleAssignPlayer = (slot, player) => {
    const key = `team_${activeTeamIdx}_${slot.id}`;
    setAllocations(prev => ({
      ...prev,
      [key]: {
        user_id: player.user_id,
        number: slot.defaultNumber || Math.floor(Math.random() * 20) + 1,
        is_captain: slot.isCaptainDefault || false
      }
    }));
    setActiveModalSlot(null);
    showNotice(`Assigned ${player.name} to ${activeTeam.name}`);
  };

  // Remove player from slot
  const handleUnassignPlayer = (key) => {
    setAllocations(prev => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setActiveEditPlayer(null);
    showNotice('Player returned to unassigned squad pool.');
  };

  // Toggle captain
  const handleToggleCaptain = (key) => {
    setAllocations(prev => {
      const current = prev[key];
      if (!current) return prev;
      return {
        ...prev,
        [key]: {
          ...current,
          is_captain: !current.is_captain
        }
      };
    });
    setActiveEditPlayer(null);
    showNotice('Captain badge updated.');
  };

  // Auto-allocate all available players evenly across teams and positions
  const handleAutoAllocate = () => {
    const nextAlloc = { ...allocations };
    const posOrder = { GOALKEEPER: 1, DEFENDER: 2, MIDFIELDER: 3, FORWARD: 4 };

    // Sort players by tactical position
    const sorted = [...roster].sort((a, b) => {
      const pA = posOrder[(a.position || '').toUpperCase()] || 5;
      const pB = posOrder[(b.position || '').toUpperCase()] || 5;
      return pA - pB;
    });

    let playerCursor = 0;
    // Iterate through slots and teams
    currentLayout.slots.forEach((slot) => {
      availableTeams.forEach((team) => {
        const key = `team_${team.id}_${slot.id}`;
        // If not already filled
        if (!nextAlloc[key]?.user_id && playerCursor < sorted.length) {
          const p = sorted[playerCursor];
          nextAlloc[key] = {
            user_id: p.user_id,
            number: slot.defaultNumber,
            is_captain: slot.isCaptainDefault || false
          };
          playerCursor++;
        }
      });
    });

    setAllocations(nextAlloc);
    showNotice(`Auto-allocated squad into ${teamsCount} teams (${currentLayout.format})!`);
  };

  // Clear allocations
  const handleClearAll = () => {
    setAllocations({});
    showNotice('All team allocations cleared.');
  };

  // Save allocations. Success is only reported once the parent's save (the API call) resolves;
  // a rejected save keeps the changes on screen and says so next to the button.
  const handleSave = async () => {
    if (saveState === 'saving') return;
    setSaveState('saving');
    setSaveError('');
    try {
      if (onSaveAllocations) {
        await onSaveAllocations(allocations);
      } else if (onUpdateEvent) {
        onUpdateEvent({ ...event, team_allocations: allocations });
      }
      setSaveState('saved');
    } catch (err) {
      setSaveState('error');
      setSaveError(err?.message || 'Could not save the lineup. Please try again.');
    }
  };

  // Copy lineup for WhatsApp
  const handleCopyWhatsApp = () => {
    let text = `⚽ MATCH LINEUP: ${event?.title || 'FuZa Fixture'}\n`;
    text += `🏟️ Format: ${currentLayout.format} (${currentLayout.pitchLabel})\n\n`;

    availableTeams.forEach((t) => {
      text += `${t.badge} ${t.name.toUpperCase()} (${t.bibName}):\n`;
      let count = 0;
      currentLayout.slots.forEach(slot => {
        const key = `team_${t.id}_${slot.id}`;
        const alloc = allocations[key];
        if (alloc?.user_id) {
          const p = getPlayer(alloc.user_id);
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
    showNotice('Match lineup copied to clipboard for WhatsApp!');
  };

  const showNotice = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const nodeSize = currentLayout.nodeSize || 50;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Notice Banner */}
      {notice && (
        <div style={{
          background: 'rgba(236, 199, 46, 0.16)',
          border: '1px solid rgba(236, 199, 46, 0.4)',
          borderRadius: '10px',
          padding: '10px 16px',
          color: 'var(--accent-gold)',
          fontSize: '0.85rem',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          animation: 'fadeIn 0.15s ease'
        }}>
          <Check size={16} /> {notice}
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
        {/* Top Bar matching screenshot */}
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
          {/* Game Format Badge (Adaptive, No Dropdown) */}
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

          {/* Team Tabs (Team A, Team B, Team C, etc.) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {availableTeams.map((t, idx) => {
              const isActive = activeTeamIdx === idx;
              const count = getTeamAllocatedCount(idx);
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
                    transition: 'all 0.18s ease'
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
                </button>
              );
            })}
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

            {/* Ghosted Opponent Slots on Top Half (as in screenshot) */}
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
              const alloc = allocations[key];
              const player = alloc?.user_id ? getPlayer(alloc.user_id) : null;

              if (player) {
                const isCaptain = alloc.is_captain;
                return (
                  <div
                    key={slot.id}
                    onClick={() => setActiveEditPlayer({ key, slot, alloc, player })}
                    style={{
                      position: 'absolute',
                      left: `${slot.x}%`,
                      top: `${slot.y}%`,
                      transform: 'translate(-50%, -50%)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      cursor: 'pointer',
                      zIndex: 10,
                      transition: 'transform 0.18s ease'
                    }}
                    title={`Click to edit ${player.name} or reassign`}
                  >
                    {/* Glowing Avatar */}
                    <div style={{ position: 'relative' }}>
                      <div
                        style={{
                          width: `${nodeSize}px`,
                          height: `${nodeSize}px`,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          background: '#0d2615',
                          border: isCaptain ? '2.5px solid #ECC72E' : `2.5px solid ${activeTeam.color}`,
                          boxShadow: isCaptain
                            ? '0 0 16px rgba(236, 199, 46, 0.8), 0 4px 10px rgba(0, 0, 0, 0.6)'
                            : `0 0 14px ${activeTeam.glow}, 0 4px 10px rgba(0, 0, 0, 0.6)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <img
                          src={avatarUrl(player)}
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

                    {/* Name */}
                    <div style={{
                      marginTop: '4px',
                      fontSize: nodeSize < 45 ? '0.74rem' : '0.84rem',
                      fontWeight: 800,
                      color: '#ffffff',
                      textShadow: '0 2px 6px rgba(0,0,0,0.95)',
                      whiteSpace: 'nowrap',
                      letterSpacing: '-0.01em'
                    }}>
                      {player.name}
                    </div>
                  </div>
                );
              }

              // Vacant Slot with Glowing Plus and "ADD PLAYER" pill
              return (
                <div
                  key={slot.id}
                  onClick={() => setActiveModalSlot(slot)}
                  style={{
                    position: 'absolute',
                    left: `${slot.x}%`,
                    top: `${slot.y}%`,
                    transform: 'translate(-50%, -50%)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    cursor: 'pointer',
                    zIndex: 10
                  }}
                  title="Click to add player"
                >
                  {/* Glowing Plus Ring */}
                  <div style={{ position: 'relative' }}>
                    <div
                      style={{
                        width: `${nodeSize}px`,
                        height: `${nodeSize}px`,
                        borderRadius: '50%',
                        background: 'rgba(0, 0, 0, 0.45)',
                        border: '2.5px solid #d4f932',
                        boxShadow: '0 0 16px rgba(212, 249, 50, 0.5), inset 0 0 10px rgba(212, 249, 50, 0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#d4f932'
                      }}
                    >
                      <Plus size={nodeSize < 42 ? 18 : 22} strokeWidth={2.8} />
                    </div>

                    {/* Notification Alert Pip '!' */}
                    <div style={{
                      position: 'absolute',
                      top: '-2px',
                      right: '-2px',
                      width: '16px',
                      height: '16px',
                      borderRadius: '50%',
                      background: '#d4f932',
                      color: '#0d2615',
                      fontWeight: 900,
                      fontSize: '0.68rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
                      border: '1.5px solid #0d2615'
                    }}>
                      !
                    </div>
                  </div>

                  {/* Black Pill with Neon Volt Border: ADD PLAYER */}
                  <div style={{
                    marginTop: '3px',
                    background: '#07160b',
                    border: '1.5px solid #d4f932',
                    color: '#d4f932',
                    padding: '2px 7px',
                    borderRadius: '5px',
                    fontSize: nodeSize < 42 ? '0.60rem' : '0.66rem',
                    fontWeight: 900,
                    letterSpacing: '0.03em',
                    textTransform: 'uppercase',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.6)',
                    whiteSpace: 'nowrap'
                  }}>
                    ADD PLAYER
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tactical Control Toolbar */}
        <div style={{
          padding: '12px 18px',
          background: 'rgba(5, 20, 11, 0.95)',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {/* Auto-Balance Button */}
            <button
              type="button"
              onClick={handleAutoAllocate}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                background: 'rgba(52, 211, 153, 0.15)',
                border: '1px solid rgba(52, 211, 153, 0.4)',
                color: '#34d399',
                fontSize: '0.82rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease'
              }}
              title="Automatically balance registered squad across all teams"
            >
              <Shuffle size={14} /> Auto-Balance Squad
            </button>

            {/* Clear All Allocations */}
            <button
              type="button"
              onClick={handleClearAll}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: 'rgba(255, 255, 255, 0.7)',
                fontSize: '0.82rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <RotateCcw size={14} /> Reset
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Copy Lineup for WhatsApp */}
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                background: 'rgba(56, 189, 248, 0.15)',
                border: '1px solid rgba(56, 189, 248, 0.4)',
                color: '#38bdf8',
                fontSize: '0.82rem',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Copy formatted lineup to clipboard for WhatsApp match chat"
            >
              <Copy size={14} /> Copy Lineup
            </button>

            {/* Save Allocations */}
            <button
              type="button"
              onClick={handleSave}
              disabled={saveState === 'saving' || (!isDirty && saveState !== 'error')}
              aria-live="polite"
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                background: isDirty || saveState === 'error'
                  ? 'linear-gradient(135deg, #ECC72E 0%, #D4A918 100%)'
                  : 'rgba(52, 211, 153, 0.15)',
                border: isDirty || saveState === 'error' ? 'none' : '1px solid rgba(52, 211, 153, 0.45)',
                color: isDirty || saveState === 'error' ? '#0d2615' : '#34d399',
                fontSize: '0.84rem',
                fontWeight: 900,
                cursor: saveState === 'saving' || (!isDirty && saveState !== 'error') ? 'default' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: isDirty ? '0 4px 12px rgba(236, 199, 46, 0.3)' : 'none',
                opacity: saveState === 'saving' ? 0.8 : 1
              }}
            >
              {saveState === 'saving' ? (
                <><Loader2 size={16} className="spin" /> Saving…</>
              ) : isDirty || saveState === 'error' ? (
                <><Check size={16} /> Save Squad Allocations</>
              ) : (
                <><Check size={16} /> Lineup saved</>
              )}
            </button>
          </div>

          {/* Save status, right next to the button so it's visible wherever the page is scrolled */}
          <div
            role="status"
            style={{
              flexBasis: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: saveState === 'error' ? '#fca5a5' : isDirty ? 'var(--accent-gold)' : 'rgba(52, 211, 153, 0.95)'
            }}
          >
            {saveState === 'error' ? (
              <><AlertCircle size={14} /> {saveError}</>
            ) : saveState === 'saving' ? (
              <>Saving lineup…</>
            ) : isDirty ? (
              <><AlertCircle size={14} /> Unsaved changes. Players won't see them until you save.</>
            ) : saveState === 'saved' ? (
              <><Check size={14} /> Saved. Signed-in players now see this lineup on the fixture page.</>
            ) : (
              <><Check size={14} /> Lineup is up to date with what players see.</>
            )}
          </div>
        </div>
      </div>

      {/* Unallocated Squad Bench Pool */}
      <div style={{
        background: 'rgba(0, 0, 0, 0.22)',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '14px',
        padding: '14px 18px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={16} style={{ color: 'var(--accent-gold)' }} />
            <span style={{ fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-main)' }}>
              Unassigned Squad Bench ({unassignedPlayers.length})
            </span>
          </div>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
            Tap any vacant slot above to assign from this bench
          </span>
        </div>

        {unassignedPlayers.length === 0 ? (
          <div style={{
            padding: '14px',
            textAlign: 'center',
            fontSize: '0.82rem',
            color: 'var(--text-dim)',
            fontStyle: 'italic',
            background: 'rgba(255, 255, 255, 0.02)',
            borderRadius: '8px'
          }}>
            {roster.length === 0
              ? 'No players registered yet for this match. Tap any vacant slot above to add walk-in or guest players.'
              : 'All registered squad members have been allocated into teams!'}
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(180px, 100%), 1fr))',
            gap: '8px',
            maxHeight: '160px',
            overflowY: 'auto'
          }}>
            {unassignedPlayers.map(p => (
              <div
                key={p.user_id}
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <div style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  overflow: 'hidden',
                  background: '#0d2615',
                  flexShrink: 0
                }}>
                  <img
                    src={avatarUrl(p)}
                    alt={p.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.name}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--accent-gold)' }}>
                    {p.position || 'Player'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Assign Player to Vacant Slot */}
      {activeModalSlot && (
        <AssignPlayerModal
          slot={activeModalSlot}
          team={activeTeam}
          unassignedPlayers={unassignedPlayers}
          allRoster={roster}
          allocatedUserMap={allocatedUserMap}
          onAssign={(player) => handleAssignPlayer(activeModalSlot, player)}
          onClose={() => setActiveModalSlot(null)}
          onAddGuest={(guestName, pos) => {
            const guestId = `guest_${Date.now()}`;
            const newGuest = {
              user_id: guestId,
              name: guestName,
              position: pos,
              username: null,
              phone: ''
            };
            setRoster(prev => [...prev, newGuest]);
            handleAssignPlayer(activeModalSlot, newGuest);
          }}
        />
      )}

      {/* Modal: Edit / Reassign Allocated Player */}
      {activeEditPlayer && (
        <EditAllocatedPlayerModal
          data={activeEditPlayer}
          team={activeTeam}
          onClose={() => setActiveEditPlayer(null)}
          onToggleCaptain={() => handleToggleCaptain(activeEditPlayer.key)}
          onUnassign={() => handleUnassignPlayer(activeEditPlayer.key)}
          onUpdateDetails={(newNumber) => {
            setAllocations(prev => ({
              ...prev,
              [activeEditPlayer.key]: {
                ...prev[activeEditPlayer.key],
                number: newNumber
              }
            }));
            setActiveEditPlayer(null);
            showNotice('Player jersey number updated.');
          }}
        />
      )}
    </div>
  );
}

// Modal for selecting a player for an empty slot
function AssignPlayerModal({
  slot,
  team,
  unassignedPlayers,
  allRoster,
  allocatedUserMap,
  onAssign,
  onClose,
  onAddGuest
}) {
  const [search, setSearch] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPos, setGuestPos] = useState(slot.shortPos || 'MID');
  const [showAddGuest, setShowAddGuest] = useState(false);

  const filtered = unassignedPlayers.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.username && p.username.toLowerCase().includes(search.toLowerCase())) ||
    (p.position && p.position.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      className="modal-overlay" style={{ zIndex: 1100 }}
    >
      <div className="modal-content-responsive" style={{
        background: 'linear-gradient(145deg, #091c10 0%, #05140b 100%)',
        border: '1.5px solid rgba(52, 211, 153, 0.4)',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '480px',
        maxHeight: '85vh',
        overflow: 'hidden',
        boxShadow: '0 25px 60px rgba(0,0,0,0.8)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 18px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(5, 20, 11, 0.95)'
        }}>
          <div>
            <div style={{ fontSize: '0.74rem', color: team.color, fontWeight: 800, letterSpacing: '0.04em' }}>
              {team.name.toUpperCase()} • ALLOCATION
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#ffffff' }}>
              Assign Player to {slot.label}
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'rgba(255,255,255,0.6)',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '16px 18px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Search */}
          <input
            type="text"
            placeholder="Search squad players..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: '8px',
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.15)',
              color: '#ffffff',
              fontSize: '0.85rem',
              outline: 'none'
            }}
          />

          {/* Quick list of unassigned players */}
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase' }}>
              Available Registered Players ({filtered.length})
            </div>
            {filtered.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.84rem' }}>
                {search ? 'No available players match your search.' : 'No registered players currently on the unassigned bench.'}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>
                {filtered.map(p => (
                  <button
                    key={p.user_id}
                    type="button"
                    onClick={() => onAssign(p)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(52, 211, 153, 0.12)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)'}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '50%', overflow: 'hidden', background: '#0d2615' }}>
                        <img
                          src={avatarUrl(p)}
                          alt={p.name}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800 }}>{p.name}</div>
                        <div style={{ fontSize: '0.7rem', color: team.color }}>{p.position || 'Player'}</div>
                      </div>
                    </div>
                    <span style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      background: 'rgba(52, 211, 153, 0.18)',
                      color: '#34d399',
                      padding: '4px 8px',
                      borderRadius: '6px'
                    }}>
                      Select
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick Add Guest / Walk-in */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '12px' }}>
            {!showAddGuest ? (
              <button
                type="button"
                onClick={() => setShowAddGuest(true)}
                style={{
                  width: '100%',
                  padding: '9px',
                  borderRadius: '8px',
                  background: 'rgba(236, 199, 46, 0.12)',
                  border: '1px dashed rgba(236, 199, 46, 0.4)',
                  color: 'var(--accent-gold)',
                  fontSize: '0.82rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <UserPlus size={15} /> Add Guest / Walk-in Player to this Slot
              </button>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                  Add Walk-in / Substitute
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Player Name (e.g. Rahul K.)"
                    value={guestName}
                    onChange={e => setGuestName(e.target.value)}
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: '8px',
                      background: 'rgba(0,0,0,0.4)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      color: '#fff',
                      fontSize: '0.82rem'
                    }}
                  />
                  <select
                    value={guestPos}
                    onChange={e => setGuestPos(e.target.value)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      background: 'rgba(0,0,0,0.4)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      color: '#fff',
                      fontSize: '0.82rem'
                    }}
                  >
                    <option value="GK">GK</option>
                    <option value="DEF">DEF</option>
                    <option value="MID">MID</option>
                    <option value="FWD">FWD</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setShowAddGuest(false)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '6px',
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.15)',
                      color: '#fff',
                      fontSize: '0.78rem',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!guestName.trim()}
                    onClick={() => {
                      if (guestName.trim()) {
                        onAddGuest(guestName.trim(), guestPos);
                      }
                    }}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '6px',
                      background: 'var(--accent-gold)',
                      border: 'none',
                      color: '#0d2615',
                      fontWeight: 800,
                      fontSize: '0.78rem',
                      cursor: guestName.trim() ? 'pointer' : 'not-allowed',
                      opacity: guestName.trim() ? 1 : 0.5
                    }}
                  >
                    Assign Guest
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Modal for editing an already allocated player
function EditAllocatedPlayerModal({
  data,
  team,
  onClose,
  onToggleCaptain,
  onUnassign,
  onUpdateDetails
}) {
  const { player, slot, alloc } = data;
  const [number, setNumber] = useState(alloc.number || slot.defaultNumber || 9);
  const [tag, setTag] = useState(alloc.role_tag || slot.defaultTag || 'Player ★');

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      className="modal-overlay" style={{ zIndex: 1100 }}
    >
      <div className="modal-content-responsive" style={{
        background: 'linear-gradient(145deg, #091c10 0%, #05140b 100%)',
        border: '1.5px solid rgba(52, 211, 153, 0.4)',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '440px',
        overflow: 'hidden',
        boxShadow: '0 25px 60px rgba(0,0,0,0.8)'
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 18px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(5, 20, 11, 0.95)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              overflow: 'hidden',
              background: '#0d2615',
              border: `2px solid ${team.color}`
            }}>
              <img
                src={avatarUrl(player)}
                alt={player.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div>
              <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#ffffff' }}>
                {player.name}
              </div>
              <div style={{ fontSize: '0.74rem', color: team.color, fontWeight: 700 }}>
                {team.name}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            type="button"
            style={{
              background: 'transparent',
              border: 'none',
              color: 'rgba(255,255,255,0.6)',
              cursor: 'pointer',
              padding: '4px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Captain Toggle */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 14px',
            borderRadius: '10px',
            background: 'rgba(236, 199, 46, 0.1)',
            border: '1px solid rgba(236, 199, 46, 0.3)'
          }}>
            <div>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                Team Captain [C]
              </div>
              <div style={{ fontSize: '0.72rem', color: 'rgba(255, 255, 255, 0.65)' }}>
                Displays golden captain badge on pitch
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleCaptain}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                background: alloc.is_captain ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                color: alloc.is_captain ? '#0d2615' : '#ffffff',
                fontWeight: 900,
                fontSize: '0.76rem',
                cursor: 'pointer'
              }}
            >
              {alloc.is_captain ? '✓ Captain' : 'Make Captain'}
            </button>
          </div>

          {/* Jersey Number */}
          <div>
            <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'rgba(255,255,255,0.7)', display: 'block', marginBottom: '4px' }}>
              Jersey Number (#)
            </label>
            <input
              type="number"
              min="1"
              max="99"
              value={number}
              onChange={e => setNumber(parseInt(e.target.value, 10) || 1)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '8px',
                background: 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(255,255,255,0.15)',
                color: team.color,
                fontWeight: 900,
                fontSize: '1rem',
                outline: 'none'
              }}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '8px' }}>
            <button
              type="button"
              onClick={onUnassign}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                background: 'rgba(248, 113, 113, 0.15)',
                border: '1px solid rgba(248, 113, 113, 0.35)',
                color: '#f87171',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Move to Bench
            </button>

            <button
              type="button"
              onClick={() => onUpdateDetails(number)}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                background: team.color,
                border: 'none',
                color: team.textActive,
                fontSize: '0.82rem',
                fontWeight: 900,
                cursor: 'pointer'
              }}
            >
              Save Jersey Number
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
