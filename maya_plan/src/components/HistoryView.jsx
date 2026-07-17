import React, { useState, useEffect } from 'react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { Clock, User, CheckCircle2, Zap } from 'lucide-react';
import { getIconForEntity } from '../utils/iconHelpers';

const HistoryView = () => {
  const { entities } = useHomeAssistant();
  const [planEntities, setPlanEntities] = useState(new Set());
  const [actionLog, setActionLog] = useState({});
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [customNames, setCustomNames] = useState({});
  const [customIcons, setCustomIcons] = useState({});

  useEffect(() => {
    // Load entities from plans
    const ids = new Set();
    const savedDevices = localStorage.getItem('maya_floorplan_devices');
    if (savedDevices) {
      try {
        const devices = JSON.parse(savedDevices);
        devices.forEach(dev => {
          if (dev.entityId) ids.add(dev.entityId);
        });
      } catch (e) {
        console.error("Error parsing floorplan devices", e);
      }
    }

    const savedDashboard = localStorage.getItem('maya_dashboard_entities');
    if (savedDashboard) {
      try {
        const dashboard = JSON.parse(savedDashboard);
        // It's an object { entityId: roomName }
        Object.keys(dashboard).forEach(entityId => ids.add(entityId));
      } catch (e) {
        console.error("Error parsing dashboard entities", e);
      }
    }
    setPlanEntities(ids);

    // Load action log
    const loadLog = () => {
      const log = localStorage.getItem('maya_action_log');
      if (log) {
        try {
          setActionLog(JSON.parse(log));
        } catch (e) {
          console.error("Error parsing action log", e);
        }
      }
    };
    loadLog();
    window.addEventListener('maya_action_logged', loadLog);

    const loadCustoms = () => {
      const savedNames = localStorage.getItem('maya_custom_names');
      if (savedNames) {
        try { setCustomNames(JSON.parse(savedNames)); } catch (e) {}
      }
      const savedIcons = localStorage.getItem('maya_custom_icons');
      if (savedIcons) {
        try { setCustomIcons(JSON.parse(savedIcons)); } catch (e) {}
      }
    };
    loadCustoms();
    window.addEventListener('maya_dashboard_updated', loadCustoms);

    // Refresh time every minute for the duration display
    const interval = setInterval(() => setCurrentTime(Date.now()), 60000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('maya_action_logged', loadLog);
      window.removeEventListener('maya_dashboard_updated', loadCustoms);
    };
  }, []);

  const getDurationString = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const diffMs = currentTime - date.getTime();
    if (diffMs < 0) return "À l'instant";

    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `depuis ${diffMins} min`;
    if (diffHours < 24) return `depuis ${diffHours}h ${diffMins % 60}m`;
    return `depuis ${diffDays} j`;
  };

  const getActivationInfo = (entityId, lastChanged) => {
    const log = actionLog[entityId];
    if (!log) return "Système";
    
    // Si l'action a été enregistrée il y a moins de 5 secondes de la date last_changed, 
    // ou si l'action est plus récente que last_changed (parfois HA a du lag),
    // on l'attribue à Maya. Sinon, l'état a probablement été changé de l'extérieur.
    const lastChangedTime = new Date(lastChanged).getTime();
    
    // On tolère jusqu'à 5 minutes (300000 ms) de décalage pour compenser les horloges désynchronisées
    if (log.timestamp >= lastChangedTime - 300000) {
      return log.profileName;
    }
    
    return "Système";
  };

  // Filter entities
  // Nous retirons "closed" et "locked" de la liste des états "éteints" car
  // un volet fermé ou une porte verrouillée est souvent considéré comme "actif" par l'utilisateur.
  const offStates = ['off', 'unavailable', 'unknown', 'idle', 'paused', 'standby'];
  
  const activeEntities = Object.values(entities)
    .filter(ent => planEntities.has(ent.entity_id))
    .filter(ent => {
      const domain = ent.entity_id.split('.')[0];
      // Ne pas afficher les capteurs dans l'historique d'activité
      if (domain === 'sensor' || domain === 'binary_sensor') return false;

      // Pour les volets (cover), on garde toujours l'historique visible sauf si indisponible
      if (domain === 'cover') {
        if (ent.state === 'unavailable' || ent.state === 'unknown') return false;
      } else {
        if (offStates.includes(ent.state)) return false;
      }

      // On garde tous les appareils actionnables qui sont allumés (même s'ils ont été allumés physiquement)
      return true;
    })
    .sort((a, b) => new Date(b.last_changed).getTime() - new Date(a.last_changed).getTime());

  return (
    <div style={{ padding: '1rem', height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <Clock size={28} color="var(--accent-cyan)" />
        <h2 style={{ color: 'var(--text-primary)', margin: 0 }}>Historique des activités</h2>
      </div>

      {activeEntities.length === 0 ? (
        <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <CheckCircle2 size={48} color="var(--accent-green)" />
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>
            Aucun appareil n'a été activé manuellement sur vos plans.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
          {activeEntities.map(ent => {
            const IconComponent = getIconForEntity(ent);
            const durationStr = getDurationString(ent.last_changed);
            const activatedBy = getActivationInfo(ent.entity_id, ent.last_changed);
            const isMayaUser = activatedBy !== "Système";

            return (
              <div 
                key={ent.entity_id} 
                className="glass-panel"
                style={{ 
                  padding: '1.25rem', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '1rem',
                  borderLeft: '4px solid var(--accent-cyan)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ 
                    width: '48px', height: '48px', borderRadius: '50%', 
                    background: 'rgba(6, 182, 212, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' 
                  }}>
                    <IconComponent size={24} color="var(--accent-cyan)" />
                  </div>
                  <div style={{ flex: 1, overflow: 'hidden' }}>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {customNames[ent.entity_id] || ent.attributes.friendly_name || ent.entity_id}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                      <span style={{ 
                        display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-cyan)',
                        boxShadow: '0 0 8px var(--accent-cyan)'
                      }} />
                      {ent.state.toUpperCase()}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', background: 'rgba(0,0,0,0.2)', padding: '0.75rem', borderRadius: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    <Clock size={16} />
                    <span>En marche {durationStr}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: isMayaUser ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {isMayaUser ? <User size={16} color="var(--accent-teal)" /> : <Zap size={16} color="var(--accent-yellow)" />}
                    <span>Activé par : <strong style={{ color: isMayaUser ? 'var(--accent-teal)' : 'var(--accent-yellow)' }}>{activatedBy}</strong></span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HistoryView;
