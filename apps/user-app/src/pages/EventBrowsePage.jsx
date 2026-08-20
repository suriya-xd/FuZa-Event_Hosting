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
          background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(15, 23, 42, 0.8) 100%)',
          border: '1px solid rgba(16, 185, 129, 0.25)'
        }}
      >
        <div style={{
          position: 'absolute',
          top: '-40px',
          right: '-40px',
          width: '200px',
          height: '200px',
          borderRadius: '50%',
          background: 'rgba(16, 185, 129, 0.15)',
          filter: 'blur(50px)'
        }} />

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 14px', borderRadius: '30px', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.3)', color: 'var(--pitch-neon)', fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>
          <Sparkles size={14} /> Weekly London Community Fixtures
        </div>

        <h1 style={{
          fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
          fontWeight: 800,
          color: '#ffffff',
          marginBottom: '12px',
          lineHeight: '1.2'
        }}>
          Find Your Next Match. <span style={{ color: 'var(--pitch-neon)' }}>Step On The Pitch.</span>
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
              background: filterMode === 'upcoming' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: filterMode === 'upcoming' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
              border: filterMode === 'upcoming' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-glass)',
              fontSize: '0.85rem',
              fontWeight: 600,
              whiteSpace: 'nowrap'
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
              background: filterMode === 'available' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: filterMode === 'available' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
              border: filterMode === 'available' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-glass)',
              fontSize: '0.85rem',
              fontWeight: 600,
              whiteSpace: 'nowrap'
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
              background: filterMode === 'all' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              color: filterMode === 'all' ? 'var(--pitch-neon)' : 'var(--text-secondary)',
              border: filterMode === 'all' ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid var(--border-glass)',
              fontSize: '0.85rem',
              fontWeight: 600,
              whiteSpace: 'nowrap'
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
        <div className="glass-panel" style={{ padding: '60px 20px', textAlign: 'center' }}>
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
