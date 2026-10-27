import React, { useState, useEffect } from 'react';
import { X, Save, Calendar, MapPin, IndianRupee, Users, Link as LinkIcon, AlertCircle } from 'lucide-react';

export default function EditEventModal({ event, onSave, onClose, isSaving }) {
  const [title, setTitle] = useState(event.title || '');
  const [description, setDescription] = useState(event.description || '');
  const [eventDate, setEventDate] = useState('');
  const [venueName, setVenueName] = useState(event.venue_name || '');
  const [venueAddress, setVenueAddress] = useState(event.venue_address || '');
  const [venueMapsUrl, setVenueMapsUrl] = useState(event.venue_maps_url || '');
  const [costRupees, setCostRupees] = useState(String(Math.round((event.cost_cents || 0) / 100)));
  const [maxParticipants, setMaxParticipants] = useState(String(event.max_participants || 14));
  const [shareSlug, setShareSlug] = useState(event.share_slug || '');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (event.event_date) {
      const d = new Date(event.event_date);
      const pad = (n) => String(n).padStart(2, '0');
      setEventDate(
        `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
      );
    }
  }, [event.event_date]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);
    const cost = parseFloat(costRupees);
    if (isNaN(cost) || cost < 0) {
      setError('Please enter a valid registration fee.');
      return;
    }
    onSave({
      title: title.trim(),
      description: description.trim(),
      event_date: new Date(eventDate).toISOString(),
      venue_name: venueName.trim(),
      venue_address: venueAddress.trim(),
      venue_maps_url: venueMapsUrl.trim() || `https://maps.google.com/?q=${encodeURIComponent(venueAddress || venueName)}`,
      cost_cents: Math.round(cost * 100),
      max_participants: parseInt(maxParticipants, 10) || 14,
      share_slug: shareSlug.trim() || event.share_slug,
    });
  };

  return (
    <div
      onClick={e => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.78)',
        backdropFilter: 'blur(6px)',
        WebkitBackdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '12px',
        animation: 'fadeIn 0.15s ease'
      }}
    >
      <div style={{
        background: 'linear-gradient(145deg, #1c4828 0%, #12331c 100%)',
        border: '1px solid rgba(236,199,46,0.3)',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '620px',
        maxHeight: '92vh',
        overflowY: 'auto',
        boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
        animation: 'slideUp 0.2s ease',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          position: 'sticky',
          top: 0,
          background: 'rgba(28, 72, 40, 0.96)',
          backdropFilter: 'blur(10px)',
          zIndex: 5
        }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#fff', marginBottom: '2px' }}>Edit Fixture</h2>
            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '280px' }}>
              {event.title}
            </p>
          </div>
          <button onClick={onClose} className="admin-btn-secondary" style={{ padding: '6px 8px', minHeight: '34px', borderRadius: '8px' }}>
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ padding: 'clamp(14px, 4vw, 22px)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {error && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '10px 14px', borderRadius: '8px',
              background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)',
              color: '#f87171', fontSize: '0.82rem', fontWeight: 600
            }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} /> {error}
            </div>
          )}

          <div>
            <label style={labelStyle}>Fixture Title *</label>
            <input type="text" value={title} onChange={e => setTitle(e.target.value)} required className="admin-input" placeholder="e.g. Friday Night 7v7" />
          </div>

          <div>
            <label style={labelStyle}>Description & Match Rules</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={3} className="admin-input" style={{ resize: 'vertical' }} placeholder="Details about pitch surface, arrival time, footwear..." />
          </div>

          <div>
            <label style={labelStyle}><Calendar size={13} style={{ display: 'inline', marginRight: '5px' }} />Date & Kickoff Time *</label>
            <input type="datetime-local" value={eventDate} onChange={e => setEventDate(e.target.value)} required className="admin-input" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
            <div>
              <label style={labelStyle}><MapPin size={13} style={{ display: 'inline', marginRight: '5px' }} />Venue Name *</label>
              <input type="text" value={venueName} onChange={e => setVenueName(e.target.value)} required className="admin-input" placeholder="e.g. Turf Arena" />
            </div>
            <div>
              <label style={labelStyle}>Full Address / Landmark *</label>
              <input type="text" value={venueAddress} onChange={e => setVenueAddress(e.target.value)} required className="admin-input" placeholder="e.g. 5th Main Rd" />
            </div>
          </div>

          <div>
            <label style={labelStyle}><LinkIcon size={13} style={{ display: 'inline', marginRight: '5px' }} />Google Maps Link (Optional)</label>
            <input type="url" value={venueMapsUrl} onChange={e => setVenueMapsUrl(e.target.value)} className="admin-input" placeholder="https://maps.google.com/?q=..." />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '12px' }}>
            <div>
              <label style={labelStyle}><IndianRupee size={13} style={{ display: 'inline', marginRight: '5px' }} />Registration Fee (₹ INR) *</label>
              <input type="number" step="1" min="0" value={costRupees} onChange={e => setCostRupees(e.target.value)} required className="admin-input" />
            </div>
            <div>
              <label style={labelStyle}><Users size={13} style={{ display: 'inline', marginRight: '5px' }} />Max Squad Limit *</label>
              <input type="number" min="2" max="50" value={maxParticipants} onChange={e => setMaxParticipants(e.target.value)} required className="admin-input" />
            </div>
          </div>

          <div>
            <label style={labelStyle}>Share Slug</label>
            <input type="text" value={shareSlug} onChange={e => setShareSlug(e.target.value)} className="admin-input" placeholder="e.g. friday-night-7v7" />
          </div>

          <div style={{ display: 'flex', gap: '10px', paddingTop: '8px' }}>
            <button type="button" onClick={onClose} className="admin-btn-secondary" disabled={isSaving} style={{ flex: 1 }}>
              Cancel
            </button>
            <button type="submit" className="admin-btn-primary" disabled={isSaving} style={{ flex: 2, padding: '11px', opacity: isSaving ? 0.7 : 1 }}>
              <Save size={15} />
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const labelStyle = {
  fontSize: '0.8rem', fontWeight: 600,
  color: 'rgba(255,255,255,0.7)',
  display: 'block', marginBottom: '5px'
};
