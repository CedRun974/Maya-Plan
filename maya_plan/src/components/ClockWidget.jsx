import React, { useState, useEffect } from 'react';

const ClockWidget = () => {
  const [time, setTime] = useState(new Date());
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    const checkEnabled = () => {
      const savedClock = localStorage.getItem('maya_widget_clock');
      setEnabled(savedClock !== 'false');
    };
    checkEnabled();
    window.addEventListener('maya_widgets_updated', checkEnabled);
    return () => window.removeEventListener('maya_widgets_updated', checkEnabled);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const interval = setInterval(() => {
      setTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, [enabled]);

  if (!enabled) return null;

  const formatTime = (date) => {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.25rem',
      padding: '1.25rem',
      background: 'rgba(15, 23, 42, 0.6)',
      borderRadius: '24px',
      border: '1px solid var(--glass-border)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      pointerEvents: 'auto',
      color: 'white',
      width: 'auto',
      minWidth: '220px',
      gridColumn: '1 / -1'
    }}>
      <h2 style={{ margin: 0, fontSize: '2.75rem', fontWeight: 300, color: 'var(--text-primary)', lineHeight: 1 }}>
        {formatTime(time)}
      </h2>
      <p style={{ margin: 0, fontSize: '1rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
        {formatDate(time)}
      </p>
    </div>
  );
};

export default ClockWidget;
