import React from 'react';

export function ReferenceBadge() {
  return (
    <div style={s.badge}>
      ⚠️ DATOS REFERENCIALES (NO OFICIALES)
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  badge: {
    display: 'inline-block',
    background: 'rgba(234, 179, 8, 0.1)',
    color: '#eab308',
    border: '1px solid #eab308',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '10px',
    fontWeight: 'bold',
    letterSpacing: '0.5px'
  }
};
