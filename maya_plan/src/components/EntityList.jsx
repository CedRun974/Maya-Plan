import React, { useState } from 'react';
import { useTuya } from './TuyaProvider';
import { Power, Settings, ChevronRight } from 'lucide-react';

const EntityList = () => {
  const { deviceList, entities, tuyaStatus, sendCommand } = useTuya();

  if (tuyaStatus !== 'configured') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Configurez Tuya pour voir vos entités.
      </div>
    );
  }

  if (!deviceList || deviceList.length === 0) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Aucune entité trouvée.
      </div>
    );
  }

  const toggleDevice = (deviceId, currentState) => {
    sendCommand(deviceId, [{ code: 'switch_led', value: currentState !== 'on' }]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {deviceList.map(device => {
        const entity = entities[device.id];
        const state = entity?.state || 'inconnu';
        const isSwitchable = device.category === 'dj' || device.category === 'cz';

        return (
          <div key={device.id} style={{
            display: 'flex',
            alignItems: 'center',
            padding: '1rem 1.5rem',
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid var(--glass-border)',
            borderRadius: '12px',
            gap: '1.5rem'
          }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.05rem' }}>
                  {device.name}
                </h4>
                <span style={{ 
                  fontSize: '0.75rem', 
                  padding: '0.15rem 0.5rem', 
                  background: 'rgba(255,255,255,0.1)', 
                  borderRadius: '100px',
                  color: 'var(--text-secondary)'
                }}>
                  {device.category}
                </span>
              </div>
              <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                {device.id}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Statut</div>
                <div style={{ 
                  color: state === 'on' ? 'var(--accent-yellow)' : 'var(--text-primary)',
                  fontWeight: 600,
                  textTransform: 'capitalize'
                }}>
                  {state}
                </div>
              </div>

              {isSwitchable && (
                <button
                  onClick={() => toggleDevice(device.id, state)}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    border: 'none',
                    background: state === 'on' ? 'var(--accent-yellow)' : 'rgba(255,255,255,0.1)',
                    color: state === 'on' ? '#000' : 'var(--text-primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: state === 'on' ? '0 0 20px rgba(234, 179, 8, 0.4)' : 'none'
                  }}
                >
                  <Power size={20} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default EntityList;
