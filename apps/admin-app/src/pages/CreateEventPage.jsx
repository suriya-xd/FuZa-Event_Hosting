import React, { useState } from 'react';
import { PlusCircle, Calendar, MapPin, PoundSterling, Users, Link as LinkIcon, CheckCircle2 } from 'lucide-react';
import { USER_APP_URL } from '../lib/api';

export default function CreateEventPage({ onCreateEvent, onNavigate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [venueMapsUrl, setVenueMapsUrl] = useState('');
  const [costPounds, setCostPounds] = useState('500.00');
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
      cost_cents: Math.round(parseFloat(costPounds || 0) * 100),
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
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 20px 60px 20px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '6px' }}>
          Create New Match Fixture
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Set up a new fixture. The shareable URL will be generated instantly and published to the User App.
        </p>
      </div>

      <div className="admin-card" style={{ padding: '32px' }}>
        {createdSuccess && (
          <div style={{
            padding: '14px 18px',
            borderRadius: '10px',
            background: 'rgba(236, 199, 46, 0.15)',
            border: '1px solid rgba(236, 199, 46, 0.35)',
            color: 'var(--accent-gold)',
            fontSize: '0.92rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '24px'
          }}>
            <CheckCircle2 size={18} /> Fixture created successfully! Redirecting to dashboard...
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
              placeholder="Details about pitch surface (4G turf), bibs, match balls, arrival time, footwear requirements..."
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

          {/* Venue Name & Address */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Venue / Pitch Name *
              </label>
              <input
                type="text"
                placeholder="e.g. Wembley Park 4G Arena"
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                required
                className="admin-input"
              />
            </div>

            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Full Address / Postcode *
              </label>
              <input
                type="text"
                placeholder="e.g. Bridge Way, London HA9 0TH"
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

          {/* Cost & Capacity */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', display: 'block', marginBottom: '6px' }}>
                Registration Fee (₹ INR) *
              </label>
              <input
                type="number"
                step="1"
                min="0"
                placeholder="500.00"
                value={costPounds}
                onChange={(e) => setCostPounds(e.target.value)}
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
            background: 'rgba(18, 51, 28, 0.6)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '10px',
            padding: '14px 16px'
          }}>
            <label style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
              <LinkIcon size={14} style={{ color: 'var(--accent-gold)' }} /> Auto-Generated Share URL Preview
            </label>
            <div style={{ fontFamily: 'monospace', fontSize: '0.86rem', color: 'var(--accent-gold)', fontWeight: 700, wordBreak: 'break-all' }}>
              {USER_APP_URL}/event/{shareSlug || 'fixture-slug'}
            </div>
          </div>

          {/* Submit */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
            <button type="submit" className="admin-btn-primary" style={{ padding: '12px 28px' }}>
              <PlusCircle size={16} />
              Publish Fixture
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
