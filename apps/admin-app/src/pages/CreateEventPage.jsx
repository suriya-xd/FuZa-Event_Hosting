import React, { useState } from 'react';
import { PlusCircle, Calendar, MapPin, Users, Link as LinkIcon, CheckCircle2, IndianRupee, ArrowLeft } from 'lucide-react';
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const newEvent = {
      id: `evt_${Math.random().toString(36).substr(2, 9)}`,
      title: title.trim(),
      description: description.trim(),
      event_date: new Date(eventDate).toISOString(),
      venue_name: venueName.trim(),
      venue_address: venueAddress.trim(),
      venue_maps_url: venueMapsUrl.trim() || `https://maps.google.com/?q=${encodeURIComponent(venueAddress || venueName)}`,
      cost_cents: Math.round(parseFloat(costRupees || 0) * 100),
      currency: 'INR',
      max_participants: parseInt(maxParticipants, 10) || 14,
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

          {/* Cost & Capacity (Responsive Grid) */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))',
            gap: '14px'
          }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Registration Fee (₹ INR) *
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
                Max Squad Limit (Players) *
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
            <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--accent-gold)', fontWeight: 700, wordBreak: 'break-all', lineHeight: 1.4 }}>
              {USER_APP_URL}/event/{shareSlug || 'fixture-slug'}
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
