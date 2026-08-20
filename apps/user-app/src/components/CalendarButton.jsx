import React from 'react';
import { CalendarPlus } from 'lucide-react';

export default function CalendarButton({ event }) {
  const downloadIcs = () => {
    const eventDate = new Date(event.event_date);
    const endDate = new Date(eventDate.getTime() + 90 * 60000); // +90 mins

    const formatToIcsDate = (date) => {
      return date.toISOString().replace(/-|:|\.\d+/g, '');
    };

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//FuZa Football//Match Calendar//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:fuza-match-${event.id}@fuza.app`,
      `DTSTAMP:${formatToIcsDate(new Date())}`,
      `DTSTART:${formatToIcsDate(eventDate)}`,
      `DTEND:${formatToIcsDate(endDate)}`,
      `SUMMARY:⚽ ${event.title}`,
      `DESCRIPTION:${event.description || 'Community Football Match'}\\n\\nVenue: ${event.venue_name}\\nAddress: ${event.venue_address}`,
      `LOCATION:${event.venue_name}, ${event.venue_address}`,
      'STATUS:CONFIRMED',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute('download', `${event.share_slug || 'fuza-match'}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <button 
      onClick={downloadIcs}
      className="btn-secondary"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        fontSize: '0.88rem',
        padding: '10px 16px'
      }}
    >
      <CalendarPlus size={16} style={{ color: 'var(--pitch-neon)' }} />
      Add to Calendar (.ics)
    </button>
  );
}
