import React from 'react';
import { useTuya } from './TuyaProvider';
import { Zap, Lightbulb, Box, Activity } from 'lucide-react';

const DeviceList = () => {
  const { deviceList, tuyaStatus } = useTuya();

  if (tuyaStatus !== 'configured') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Configurez Tuya pour voir vos appareils.
      </div>
    );
  }

  if (!deviceList || deviceList.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Aucun appareil trouvé.
      </div>
    );
  }

  const getIconForCategory = (category) => {
    switch (category) {
      case 'dj': // lumière
        return <Lightbulb size={24} color="var(--accent-yellow)" />;
      case 'cz': // prise
        return <Zap size={24} color="var(--accent-green)" />;
      case 'wsdcg': // capteur temp
        return <Activity size={24} color="var(--accent-blue)" />;
      default:
        return <Box size={24} color="var(--text-secondary)" />;
    }
  };

  return (
    <div style={{ 
      display: 'grid', 
      gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
      gap: '1.5rem' 
    }}>
      {deviceList.map(device => (
        <div key={device.id} className="glass-panel" style={{
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
          transition: 'transform 0.2s',
          cursor: 'pointer'
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ 
              width: 48, 
              height: 48, 
              borderRadius: '12px', 
              background: 'rgba(255,255,255,0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid var(--glass-border)'
            }}>
              {getIconForCategory(device.category)}
            </div>
            <div style={{ 
              padding: '0.25rem 0.75rem', 
              borderRadius: '100px', 
              fontSize: '0.75rem', 
              fontWeight: 600,
              background: device.online ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
              color: device.online ? 'var(--accent-green)' : 'var(--accent-red)'
            }}>
              {device.online ? 'En ligne' : 'Hors ligne'}
            </div>
          </div>
          
          <div>
            <h3 style={{ margin: '0 0 0.25rem 0', color: 'var(--text-primary)', fontSize: '1.1rem' }}>
              {device.name}
            </h3>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Catégorie: {device.category}
            </p>
          </div>

          <div style={{ 
            marginTop: 'auto', 
            paddingTop: '1rem', 
            borderTop: '1px solid var(--glass-border)',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
            fontFamily: 'monospace'
          }}>
            ID: {device.id}
          </div>
        </div>
      ))}
    </div>
  );
};

export default DeviceList;
