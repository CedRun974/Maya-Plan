import React from 'react';
import { ChevronRight } from 'lucide-react';

const IntegrationCard = ({ icon: Icon, title, subtitle, devicesCount, color, hasError }) => {
  return (
    <div 
      className="glass-panel integration-card"
      style={{
        padding: '1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        position: 'relative',
        overflow: 'hidden',
        border: hasError ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--glass-border)',
        background: hasError ? 'rgba(239, 68, 68, 0.05)' : 'var(--glass-bg)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = `0 12px 40px rgba(0,0,0,0.5), 0 0 20px ${color}20`;
        e.currentTarget.style.border = `1px solid ${color}50`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--glass-shadow)';
        e.currentTarget.style.border = hasError ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid var(--glass-border)';
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          width: '48px', 
          height: '48px', 
          borderRadius: '12px',
          background: `${color}15`,
          border: `1px solid ${color}30`
        }}>
          <Icon size={24} color={color} />
        </div>
        <ChevronRight size={20} color="var(--text-secondary)" style={{ opacity: 0.5 }} />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}>
          {title}
        </h3>
        {subtitle && (
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {subtitle}
          </span>
        )}
      </div>

      <div style={{ 
        marginTop: 'auto', 
        paddingTop: '1rem', 
        borderTop: '1px solid var(--glass-border)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.85rem'
      }}>
        <span style={{ color: hasError ? 'var(--accent-red)' : 'var(--text-secondary)' }}>
          {devicesCount} {devicesCount > 1 ? 'appareils' : 'appareil'}
        </span>
        {hasError && (
          <span style={{ color: 'var(--accent-red)', fontWeight: 500, fontSize: '0.75rem' }}>
            Erreur
          </span>
        )}
      </div>
    </div>
  );
};

export default IntegrationCard;
