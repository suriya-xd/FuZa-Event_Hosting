import React, { useState } from 'react';
import EventCard from '../components/EventCard';
import { Search, Filter, Sparkles, MapPin } from 'lucide-react';

export default function EventBrowsePage({ events = [], onSelectEvent, registeredEventIds = [] }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState('upcoming'); // 'upcoming', 'all', 'available'

  const filteredEvents = events.filter(event => {
    const matchesSearch = 
      event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.venue_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.venue_address.toLowerCase().includes(searchQuery.toLowerCase());

    const isUpcoming = new Date(event.event_date) > new Date();
    const isAvailable = (event.participant_count || 0) < event.max_participants;

    if (!matchesSearch) return false;
    if (filterMode === 'upcoming') return isUpcoming;
    if (filterMode === 'available') return isUpcoming && isAvailable;
    return true;
  });

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      {/* Hero Banner */}
      <div 
        className="glass-panel"
        style={{
          padding: '36px 32px',
          marginBottom: '36px',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, rgba(47, 120, 66, 0.45) 0%, rgba(26, 69, 38, 0.95) 50%, rgba(236, 199, 46, 0.15) 100%)',
          border: '1px solid var(--border-gold)',
          boxShadow: '0 8px 30px -4px rgba(0, 0, 0, 0.35)'
        }}
      >
        <div style={{
          position: 'absolute',
          top: '-40px',
          right: '-40px',
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'rgba(236, 199, 46, 0.18)',
          filter: 'blur(50px)'
        }} />

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '30px', background: 'rgba(236, 199, 46, 0.15)', border: '1px solid rgba(236, 199, 46, 0.35)', color: 'var(--accent-gold)', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>
          <Sparkles size={14} style={{ color: 'var(--accent-gold)' }} /> Weekly London Community Fixtures
        </div>

        <h1 style={{
          fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
          fontWeight: 800,
          color: 'var(--text-primary)',
          marginBottom: '12px',
          lineHeight: '1.2'
        }}>
          Find Your Next Match. <span style={{ color: 'var(--accent-gold)' }}>Step On The Pitch.</span>
        </h1>

        <p style={{
          color: 'var(--text-secondary)',
          fontSize: '1rem',
          maxWidth: '620px',
          lineHeight: '1.5'
        }}>
          Organized 5v5, 7v7, and 8v8 community football with balanced teams, match photos, transparent squad rosters, and instant calendar sync.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '14px',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '28px'
      }}>
        {/* Search Input */}
        <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: '440px' }}>
          <Search size={18} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search matches by title or venue..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field"
            style={{ paddingLeft: '42px' }}
          />
        </div>

        {/* Filter Pills (Horizontally Swipeable on Mobile) */}
        <div className="horizontal-scroll-container" style={{ width: '100%', maxWidth: '100%' }}>
          <button
            onClick={() => setFilterMode('upcoming')}
            className="horizontal-scroll-item"
            style={{
              padding: '10px 18px',
              borderRadius: '20px',
              background: filterMode === 'upcoming' ? 'var(--accent-gold)' : 'var(--bg-card)',
              color: filterMode === 'upcoming' ? '#0d2615' : 'var(--text-secondary)',
              border: filterMode === 'upcoming' ? '1px solid var(--accent-gold)' : '1px solid var(--border-glass)',
              fontSize: '0.85rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              boxShadow: filterMode === 'upcoming' ? '0 4px 12px var(--accent-gold-glow)' : '0 2px 6px rgba(0, 0, 0, 0.15)',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            Upcoming Fixtures
          </button>

          <button
            onClick={() => setFilterMode('available')}
            className="horizontal-scroll-item"
            style={{
              padding: '10px 18px',
              borderRadius: '20px',
              background: filterMode === 'available' ? 'var(--accent-gold)' : 'var(--bg-card)',
              color: filterMode === 'available' ? '#0d2615' : 'var(--text-secondary)',
              border: filterMode === 'available' ? '1px solid var(--accent-gold)' : '1px solid var(--border-glass)',
              fontSize: '0.85rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              boxShadow: filterMode === 'available' ? '0 4px 12px var(--accent-gold-glow)' : '0 2px 6px rgba(0, 0, 0, 0.15)',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            Open Spots Only
          </button>

          <button
            onClick={() => setFilterMode('all')}
            className="horizontal-scroll-item"
            style={{
              padding: '10px 18px',
              borderRadius: '20px',
              background: filterMode === 'all' ? 'var(--accent-gold)' : 'var(--bg-card)',
              color: filterMode === 'all' ? '#0d2615' : 'var(--text-secondary)',
              border: filterMode === 'all' ? '1px solid var(--accent-gold)' : '1px solid var(--border-glass)',
              fontSize: '0.85rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              boxShadow: filterMode === 'all' ? '0 4px 12px var(--accent-gold-glow)' : '0 2px 6px rgba(0, 0, 0, 0.15)',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            All Matches
          </button>
        </div>
      </div>

      {/* Event Grid */}
      {filteredEvents.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))',
          gap: '20px'
        }}>
          {filteredEvents.map(event => (
            <EventCard
              key={event.id}
              event={event}
              onSelect={onSelectEvent}
              isRegistered={registeredEventIds.includes(event.id)}
            />
          ))}
        </div>
      ) : (
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center', background: 'var(--bg-card)' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🔍</div>
          <h3 style={{ fontSize: '1.2rem', color: 'var(--text-primary)', marginBottom: '8px' }}>No fixtures found</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Try adjusting your search criteria or switch to "All Matches".
          </p>
        </div>
      )}
    </div>
  );
}
