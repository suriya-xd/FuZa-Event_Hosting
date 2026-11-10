import React from 'react';
import { Image } from 'lucide-react';

export default function ComingSoon({ title, message }) {
  return (
    <div className="wrap wrap--narrow page">
      <div className="empty">
        <div className="empty-icon"><Image size={26} aria-hidden="true" /></div>
        <h1 style={{ fontSize: 'var(--t-h2)', marginBottom: 'var(--s-2)' }}>{title}</h1>
        <p>{message}</p>
      </div>
    </div>
  );
}
