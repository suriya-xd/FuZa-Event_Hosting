import React, { useState, useMemo, useEffect } from 'react';
import { User, Shield, Users, Trophy } from 'lucide-react';
import UserTeamsPitchView, { getTeamConfig } from './UserTeamsPitchView';

export default function RosterGrid({ 
  participants = [], 
  maxParticipants = 14, 
  teamsPerSession = 2,
  teamAllocations = {},
  gameFormat = '5v5',
  event = null,
  currentUser = null
}) {
  const getPositionBadgeClass = (pos) => {
    switch (pos?.toLowerCase()) {
      case 'goalkeeper': return 'badge-pos-gk';
      case 'defender': return 'badge-pos-def';
      case 'midfielder': return 'badge-pos-mid';
      case 'forward': return 'badge-pos-fwd';
      default: return 'badge-pos-mid';
    }
  };

  const emptySlotsCount = Math.max(0, maxParticipants - participants.length);

  // Check how many players have been assigned to teams
  const totalAllocatedCount = useMemo(() => {
    if (!teamAllocations) return 0;
    return Object.values(teamAllocations).filter(v => v && v.user_id).length;
  }, [teamAllocations]);

  const hasTeamsAssigned = totalAllocatedCount > 0;

  // Build a lookup map of player user_id -> { team, number, is_captain }
  const userTeamMap = useMemo(() => {
    const map = {};
    if (!teamAllocations) return map;
    Object.entries(teamAllocations).forEach(([key, val]) => {
      if (val && val.user_id) {
        const parts = key.split('_');
        const teamIdx = parseInt(parts[1], 10);
        const team = getTeamConfig(teamIdx);
        map[String(val.user_id)] = {
          team,
          number: val.number,
          is_captain: val.is_captain
        };
      }
    });
    return map;
  }, [teamAllocations]);

  // Default to 'teams' tab if admin has assigned teams, else 'squad'
  const [activeTab, setActiveTab] = useState(hasTeamsAssigned ? 'teams' : 'squad');

  // Update tab if allocations become available dynamically
  useEffect(() => {
    if (hasTeamsAssigned) {
      setActiveTab('teams');
    }
  }, [hasTeamsAssigned]);

  return (
    <div style={{ marginTop: '10px' }}>
      {/* Top Header & View Mode Switcher */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        marginBottom: '20px',
        borderBottom: '1px solid var(--border-glass)',
        paddingBottom: '16px'
      }}>
        <div>
          <h3 style={{
            fontSize: '1.25rem',
            fontWeight: 800,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            margin: '0 0 4px 0'
          }}>
            <Shield size={20} style={{ color: 'var(--accent-gold)' }} />
            Match Squad & Teams
          </h3>
          <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            {hasTeamsAssigned 
              ? `Admin assigned ${totalAllocatedCount} players across ${teamsPerSession || 2} teams.` 
              : 'Registered participants for this match session.'}
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: 'rgba(0, 0, 0, 0.35)',
          padding: '4px',
          borderRadius: '12px',
          border: '1px solid var(--border-glass)'
        }}>
          <button
            type="button"
            onClick={() => setActiveTab('teams')}
            style={{
              padding: '8px 16px',
              borderRadius: '9px',
              fontSize: '0.84rem',
              fontWeight: 800,
              background: activeTab === 'teams' ? 'var(--accent-gold)' : 'transparent',
              color: activeTab === 'teams' ? '#0d2615' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeTab === 'teams' ? '0 2px 8px var(--accent-gold-glow)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <Shield size={15} />
            <span>Teams</span>
            {hasTeamsAssigned && (
              <span style={{
                fontSize: '0.7rem',
                fontWeight: 900,
                background: activeTab === 'teams' ? '#0d2615' : 'rgba(236, 199, 46, 0.2)',
                color: activeTab === 'teams' ? 'var(--accent-gold)' : 'var(--accent-gold)',
                padding: '1px 6px',
                borderRadius: '6px'
              }}>
                {totalAllocatedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('squad')}
            style={{
              padding: '8px 16px',
              borderRadius: '9px',
              fontSize: '0.84rem',
              fontWeight: 800,
              background: activeTab === 'squad' ? 'var(--accent-gold)' : 'transparent',
              color: activeTab === 'squad' ? '#0d2615' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeTab === 'squad' ? '0 2px 8px var(--accent-gold-glow)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <Users size={15} />
            <span>Squad List</span>
            <span style={{
              fontSize: '0.7rem',
              fontWeight: 800,
              opacity: activeTab === 'squad' ? 0.9 : 0.65
            }}>
              ({participants.length}/{maxParticipants})
            </span>
          </button>
        </div>
      </div>

      {/* Tab 1: Teams Tactical Pitch View */}
      {activeTab === 'teams' && (
        <UserTeamsPitchView
          event={event}
          participants={participants}
          teamAllocations={teamAllocations}
          gameFormat={gameFormat}
          teamsPerSession={teamsPerSession}
          currentUser={currentUser}
        />
      )}

      {/* Tab 2: Full Registered Squad Grid */}
      {activeTab === 'squad' && (
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Registered Participants
              </span>
              {teamsPerSession && (
                <span style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: 'var(--accent-gold)',
                  background: 'rgba(236, 199, 46, 0.12)',
                  border: '1px solid rgba(236, 199, 46, 0.3)',
                  padding: '2px 8px',
                  borderRadius: '6px'
                }}>
                  {teamsPerSession} Teams Format
                </span>
              )}
            </div>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              {emptySlotsCount === 0 ? 'Squad Full' : `${emptySlotsCount} open spots remaining`}
            </span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 180px), 1fr))',
            gap: '12px'
          }}>
            {participants.map((player, idx) => {
              const assignedTeamInfo = userTeamMap[String(player.user_id)] || userTeamMap[String(player.id)];
              const isCurrentUser = currentUser?.id && (String(currentUser.id) === String(player.user_id) || String(currentUser.id) === String(player.id));

              return (
                <div 
                  key={player.registration_id || player.user_id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: isCurrentUser ? 'rgba(236, 199, 46, 0.1)' : 'var(--bg-card)',
                    border: isCurrentUser ? '1.5px solid var(--accent-gold)' : '1px solid var(--border-glass)',
                    boxShadow: '0 2px 6px rgba(0, 0, 0, 0.15)',
                    transition: 'all 0.2s ease',
                    position: 'relative'
                  }}
                >
                  {/* Player Avatar */}
                  <div style={{ position: 'relative' }}>
                    <img 
                      src={player.display_picture_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.name}`} 
                      alt={player.name}
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '10px',
                        objectFit: 'cover',
                        border: assignedTeamInfo ? `2px solid ${assignedTeamInfo.team.color}` : '1.5px solid var(--accent-gold)'
                      }}
                    />
                    <div style={{
                      position: 'absolute',
                      bottom: '-4px',
                      right: '-4px',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: assignedTeamInfo ? assignedTeamInfo.team.color : 'var(--accent-gold)',
                      border: '1px solid #12331c',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      color: assignedTeamInfo ? assignedTeamInfo.team.textActive : '#0d2615'
                    }}>
                      {assignedTeamInfo ? `#${assignedTeamInfo.number}` : idx + 1}
                    </div>
                  </div>

                  {/* Player Details */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      color: isCurrentUser ? 'var(--accent-gold)' : 'var(--text-primary)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      {player.name}
                    </div>
                    <div style={{
                      fontSize: '0.74rem',
                      color: 'var(--text-muted)',
                      marginBottom: '4px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}>
                      @{player.username || 'player'}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span className={`badge-pos ${getPositionBadgeClass(player.position)}`}>
                        {player.position || 'Midfielder'}
                      </span>

                      {/* Assigned Team Badge */}
                      {assignedTeamInfo && (
                        <span style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: assignedTeamInfo.team.color,
                          color: assignedTeamInfo.team.textActive,
                          padding: '1px 5px',
                          borderRadius: '4px',
                          whiteSpace: 'nowrap'
                        }}>
                          {assignedTeamInfo.team.name}
                        </span>
                      )}

                      {isCurrentUser && (
                        <span style={{
                          fontSize: '0.66rem',
                          fontWeight: 900,
                          background: '#ECC72E',
                          color: '#0d2615',
                          padding: '1px 4px',
                          borderRadius: '4px'
                        }}>
                          YOU
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Empty Slot Placeholders */}
            {Array.from({ length: emptySlotsCount }).map((_, idx) => (
              <div 
                key={`empty-${idx}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '12px',
                  background: 'var(--bg-subtle)',
                  border: '1px dashed rgba(255, 255, 255, 0.15)',
                  opacity: 0.8
                }}
              >
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '10px',
                  background: 'var(--bg-input)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted)'
                }}>
                  <User size={18} />
                </div>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                    Spot {participants.length + idx + 1}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Available
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
