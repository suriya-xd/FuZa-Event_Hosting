import React from 'react';
import { Image } from 'lucide-react';

export default function ComingSoon({ title, message }) {
  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '64px 20px', textAlign: 'center' }}>
      <div style={{
        width: '64px', height: '64px', borderRadius: '18px', margin: '0 auto 20px auto',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(236, 199, 46, 0.15)', border: '1px solid rgba(236, 199, 46, 0.35)', color: 'var(--accent-gold)'
      }}>
        <Image size={28} />
      </div>
      <div style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '20px', background: 'rgba(236, 199, 46, 0.15)', border: '1px solid rgba(236, 199, 46, 0.35)', color: 'var(--accent-gold)', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>
        Coming soon
      </div>
      <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>{title}</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5 }}>{message}</p>
    </div>
  );
}
