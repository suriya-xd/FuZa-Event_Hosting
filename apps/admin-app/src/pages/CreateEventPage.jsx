import React, { useState } from 'react';
import { PlusCircle, Calendar, MapPin, Users, Link as LinkIcon, CheckCircle2, IndianRupee, ArrowLeft, Shield } from 'lucide-react';
import { USER_APP_URL } from '../lib/api';

export default function CreateEventPage({ onCreateEvent, onNavigate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [venueMapsUrl, setVenueMapsUrl] = useState('');
  const [costRupees, setCostRupees] = useState('500');
  const [maxParticipants, setMaxParticipants] = useState('14');
  const [teamsPerSession, setTeamsPerSession] = useState(2);
  const [gameFormat, setGameFormat] = useState('5v5'); // '5v5', '7v7', '9v9', '11v11'
  const [shareSlug, setShareSlug] = useState('');
  const [createdSuccess, setCreatedSuccess] = useState(false);

  // Auto-generate slug when title changes
  const handleTitleChange = (e) => {
    const val = e.target.value;
    setTitle(val);
    if (!shareSlug || shareSlug === autoGenerateSlug(title)) {
      setShareSlug(autoGenerateSlug(val));
    }
  };

  const autoGenerateSlug = (text) => {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/[\s-]+/g, '-');
  };

  const parsedTeams = Math.max(2, parseInt(teamsPerSession, 10) || 2);
  const parsedSquad = Math.max(2, parseInt(maxParticipants, 10) || 14);
  const playersPerTeam = Math.floor(parsedSquad / parsedTeams);
  const remainder = parsedSquad % parsedTeams;

  const getFormatSummary = () => {
    let modeTitle = `${gameFormat} Head-to-Head Match`;
    if (parsedTeams === 3) modeTitle = `${gameFormat} 3-Team Rotation (King of Pitch)`;
    else if (parsedTeams === 4) modeTitle = `${gameFormat} 4-Team Mini-Tournament`;
    else if (parsedTeams > 4) modeTitle = `${gameFormat} ${parsedTeams}-Team Session`;

    let breakdown = `~${playersPerTeam} players per team (${gameFormat} on pitch)`;
    if (remainder > 0) {
      breakdown = `~${playersPerTeam} to ${playersPerTeam + 1} players per team (${gameFormat} on pitch with ${remainder} rolling sub${remainder > 1 ? 's' : ''})`;
    }
    return { modeTitle, breakdown };
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const teamsCount = Math.max(2, parseInt(teamsPerSession, 10) || 2);
    const baseDesc = description.trim().replace(/<!--fuza_meta:[\s\S]*?-->/g, '').trim();
    const meta = {
      teams_per_session: teamsCount,
      game_format: gameFormat,
      team_allocations: {}
    };
    const finalDesc = baseDesc ? `${baseDesc}<!--fuza_meta:${JSON.stringify(meta)}-->` : `<!--fuza_meta:${JSON.stringify(meta)}-->`;

    const newEvent = {
      id: `evt_${Math.random().toString(36).substr(2, 9)}`,
      title: title.trim(),
      description: finalDesc,
      event_date: new Date(eventDate).toISOString(),
      venue_name: venueName.trim(),
      venue_address: venueAddress.trim(),
      venue_maps_url: venueMapsUrl.trim() || `https://maps.google.com/?q=${encodeURIComponent(venueAddress || venueName)}`,
      cost_cents: Math.round(parseFloat(costRupees || 0) * 100),
      currency: 'INR',
      max_participants: parseInt(maxParticipants, 10) || 14,
      teams_per_session: teamsCount,
      game_format: gameFormat,
      share_slug: shareSlug.trim() || autoGenerateSlug(title),
      participant_count: 0,
      participants: []
    };

    onCreateEvent(newEvent);
    setCreatedSuccess(true);
    setTimeout(() => {
      onNavigate('dashboard');
    }, 1500);
  };

  return (
    <div className="admin-page-container" style={{ maxWidth: '800px' }}>
      {/* Header with back button */}
      <div style={{ marginBottom: '20px' }}>
        <button
          onClick={() => onNavigate('dashboard')}
          className="admin-btn-secondary"
          style={{ padding: '6px 12px', fontSize: '0.8rem', marginBottom: '14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <ArrowLeft size={14} /> Back to Dashboard
        </button>
        <h1 style={{ fontSize: 'clamp(1.4rem, 5vw, 1.85rem)', fontWeight: 800, color: 'var(--text-main)', marginBottom: '6px', letterSpacing: '-0.02em' }}>
          Create New Match Fixture
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.4 }}>
          Set up a new fixture. The shareable URL will be generated instantly and published to the live user app.
        </p>
      </div>

      <div className="admin-card" style={{ padding: 'clamp(16px, 4vw, 30px)' }}>
        {createdSuccess && (
          <div style={{
            padding: '14px 16px',
            borderRadius: '10px',
            background: 'rgba(236, 199, 46, 0.15)',
            border: '1px solid rgba(236, 199, 46, 0.35)',
            color: 'var(--accent-gold)',
            fontSize: '0.9rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px'
          }}>
            <CheckCircle2 size={18} style={{ flexShrink: 0 }} /> Fixture created successfully! Redirecting...
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Title */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Fixture Title *
            </label>
            <input
              type="text"
              placeholder="e.g. Friday Night 7v7 Under the Lights"
              value={title}
              onChange={handleTitleChange}
              required
              className="admin-input"
            />
          </div>

          {/* Description */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Description & Match Rules
            </label>
            <textarea
              placeholder="Details about pitch surface (4G turf), bibs, arrival time, footwear requirements..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="admin-input"
              style={{ resize: 'vertical' }}
            />
          </div>

          {/* Date & Time */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Date & Kickoff Time *
            </label>
            <input
              type="datetime-local"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
              className="admin-input"
            />
          </div>

          {/* Venue Name & Address (Responsive Grid) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
            gap: '14px'
          }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Venue / Pitch Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Turf Arena Whitefield"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                required
                className="admin-input"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Full Address / Landmark *
              </label>
              <input
                type="text"
                placeholder="e.g. 5th Main Rd, Bengaluru 560066"
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                required
                className="admin-input"
              />
            </div>
          </div>

          {/* Maps URL */}
          <div>
            <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
              Google Maps Location Link (Optional)
            </label>
            <input
              type="url"
              placeholder="https://maps.google.com/?q=..."
              value={venueMapsUrl}
              onChange={(e) => setVenueMapsUrl(e.target.value)}
              className="admin-input"
            />
          </div>

          {/* Match Format, Cost & Teams per Session */}
          <div style={{
            background: 'rgba(0, 0, 0, 0.22)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '14px',
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            {/* Game Format: 5v5, 7v7, 9v9, 11v11 */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Shield size={14} style={{ color: 'var(--accent-gold)' }} /> Game Match Format *
                </label>
                <span style={{ fontSize: '0.74rem', color: 'var(--accent-gold)', fontWeight: 700 }}>
                  Active: {gameFormat} ({gameFormat === '5v5' ? '5 on pitch' : gameFormat === '7v7' ? '7 on pitch' : gameFormat === '9v9' ? '9 on pitch' : '11 on pitch'})
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
                {[
                  { format: '5v5', label: '5v5', pitchCount: 5, tag: 'Futsal / Fast Pace' },
                  { format: '7v7', label: '7v7', pitchCount: 7, tag: 'Medium Turf' },
                  { format: '9v9', label: '9v9', pitchCount: 9, tag: 'Large Turf' },
                  { format: '11v11', label: '11v11', pitchCount: 11, tag: 'Full Pitch 11s' },
                ].map((item) => {
                  const isSelected = gameFormat === item.format;
                  return (
                    <button
                      key={item.format}
                      type="button"
                      onClick={() => {
                        setGameFormat(item.format);
                        // Suggest balanced squad size based on format and teams count
                        setMaxParticipants(String(item.pitchCount * parsedTeams));
                      }}
                      style={{
                        padding: '12px 10px',
                        borderRadius: '10px',
                        background: isSelected ? 'rgba(236, 199, 46, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                        border: isSelected ? '2px solid var(--accent-gold)' : '1px solid rgba(255, 255, 255, 0.12)',
                        color: isSelected ? 'var(--accent-gold)' : 'var(--text-muted)',
                        boxShadow: isSelected ? '0 0 12px rgba(236, 199, 46, 0.3)' : 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '3px',
                        cursor: 'pointer',
                        transition: 'all 0.18s ease'
                      }}
                    >
                      <span style={{ fontSize: '1.05rem', fontWeight: 900 }}>{item.label}</span>
                      <span style={{ fontSize: '0.68rem', opacity: 0.85, textAlign: 'center' }}>{item.tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
              gap: '14px'
            }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  <IndianRupee size={13} style={{ display: 'inline', marginRight: '4px' }} />Registration Fee (₹ INR) *
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  placeholder="500"
                  value={costRupees}
                  onChange={(e) => setCostRupees(e.target.value)}
                  required
                  className="admin-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  <Users size={13} style={{ display: 'inline', marginRight: '4px' }} />Max Squad Limit (Players) *
                </label>
                <input
                  type="number"
                  min="2"
                  max="50"
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(e.target.value)}
                  required
                  className="admin-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                  <Shield size={13} style={{ display: 'inline', marginRight: '4px', color: 'var(--accent-gold)' }} />Teams per Session *
                </label>
                <input
                  type="number"
                  min="2"
                  max="12"
                  value={teamsPerSession}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setTeamsPerSession(isNaN(val) ? '' : Math.max(2, Math.min(12, val)));
                  }}
                  required
                  className="admin-input"
                  style={{ fontWeight: 700, color: 'var(--accent-gold)' }}
                />
              </div>
            </div>

            {/* Teams per Session Preset Pills */}
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-dim)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Quick Choose: Number of Teams
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px' }}>
                {[
                  { count: 2, label: '2 Teams', desc: 'Direct Head-to-Head' },
                  { count: 3, label: '3 Teams', desc: '3-Way Rotation' },
                  { count: 4, label: '4 Teams', desc: 'Mini Tournament' }
                ].map(opt => {
                  const isSelected = parsedTeams === opt.count;
                  return (
                    <button
                      type="button"
                      key={opt.count}
                      onClick={() => {
                        setTeamsPerSession(opt.count);
                        if (opt.count === 3 && parsedSquad === 14) setMaxParticipants('15');
                        if (opt.count === 4 && parsedSquad === 14) setMaxParticipants('16');
                        if (opt.count === 2 && parsedSquad === 15) setMaxParticipants('14');
                      }}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: isSelected ? 'rgba(236, 199, 46, 0.16)' : 'rgba(255, 255, 255, 0.04)',
                        border: isSelected ? '1.5px solid var(--accent-gold)' : '1px solid rgba(255, 255, 255, 0.12)',
                        color: isSelected ? 'var(--accent-gold)' : 'var(--text-muted)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '3px',
                        cursor: 'pointer',
                        transition: 'all 0.18s ease'
                      }}
                    >
                      <span style={{ fontSize: '0.9rem', fontWeight: 800 }}>{opt.label}</span>
                      <span style={{ fontSize: '0.7rem', opacity: 0.85 }}>{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Live Format Breakdown & Suggested Squad Capacities */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(28, 72, 40, 0.85) 0%, rgba(18, 51, 28, 0.95) 100%)',
              border: '1px solid rgba(236, 199, 46, 0.35)',
              borderRadius: '10px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: '200px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: 'rgba(236, 199, 46, 0.18)',
                  border: '1.5px solid rgba(236, 199, 46, 0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-gold)',
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  flexShrink: 0
                }}>
                  {parsedTeams}T
                </div>
                <div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#ffffff' }}>
                    {getFormatSummary().modeTitle}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', marginTop: '2px', fontWeight: 500 }}>
                    {getFormatSummary().breakdown}
                  </div>
                </div>
              </div>

              {/* Recommended squad limits for chosen team count */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontWeight: 600 }}>Suggested:</span>
                {(parsedTeams === 2 
                  ? [10, 12, 14, 16] 
                  : parsedTeams === 3 
                    ? [12, 15, 18, 21] 
                    : [16, 20, 24]
                ).map(num => (
                  <button
                    type="button"
                    key={num}
                    onClick={() => setMaxParticipants(String(num))}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      background: parsedSquad === num ? 'var(--accent-gold)' : 'rgba(255, 255, 255, 0.08)',
                      color: parsedSquad === num ? '#0f2c17' : 'var(--text-muted)',
                      border: parsedSquad === num ? '1px solid var(--accent-gold)' : '1px solid rgba(255, 255, 255, 0.15)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {num} players
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Share Slug Preview */}
          <div style={{
            background: 'rgba(18, 51, 28, 0.65)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '12px 14px'
          }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <LinkIcon size={14} style={{ color: 'var(--accent-gold)' }} /> Auto-Generated Share URL Preview
            </label>
            <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--accent-gold)', fontWeight: 700, overflowWrap: 'anywhere', lineHeight: 1.4 }}>
              {USER_APP_URL}/event/<wbr />{shareSlug || 'fixture-slug'}
            </div>
          </div>

          {/* Submit Action */}
          <div style={{ marginTop: '10px' }}>
            <button
              type="submit"
              className="admin-btn-primary"
              style={{
                width: '100%',
                padding: '13px 20px',
                fontSize: '0.95rem'
              }}
            >
              <PlusCircle size={17} />
              Publish Fixture
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
