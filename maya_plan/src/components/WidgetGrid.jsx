import React, { useState, useEffect } from 'react';
import { 
  Lightbulb, Shield, Camera, Blinds, Lock, Unlock, Thermometer, 
  Trash2, Fuel, BookOpen, Tv, Zap, Bell, ShieldAlert, Pause, Play, FastForward, Rewind, AlertCircle, Eye, EyeOff, Activity, ThermometerSun, Monitor, Speaker, Wifi, Server, Fan, X, Home, Bath, Briefcase, Coffee, Sofa, BedDouble, TreePine, Car, Wind
} from 'lucide-react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { useTuya } from './TuyaProvider';

// Configuration des IDs de vos entités Home Assistant
const ENTITIES = {
  light: 'light.salon',
  alarm: 'alarm_control_panel.alarme_maison',
  lock: 'lock.porte_entree',
  climate: 'climate.thermostat',
  media_player: 'media_player.freebox_player',
  power: 'sensor.consommation_maison_power',
  energy_daily: 'sensor.consommation_maison_energy_daily',
  cover: 'cover.volets_maison'
};

const WidgetGrid = () => {
  const { entities, callService, connected, error } = useHomeAssistant();
  const { tuyaStatus, error: tuyaError } = useTuya();
  const [pinnedEntities, setPinnedEntities] = useState({});
  const [lastKnownStates, setLastKnownStates] = useState({});
  const [activeRoom, setActiveRoom] = useState(null);
  const [customNames, setCustomNames] = useState({});
  const [customIcons, setCustomIcons] = useState({});

  // Dictionnaire de traduction des états Home Assistant
  const translateState = (state) => {
    const map = {
      'on': 'Allumé',
      'off': 'Éteint',
      'open': 'Ouvert',
      'closed': 'Fermé',
      'opening': 'Ouverture...',
      'closing': 'Fermeture...',
      'unavailable': 'Indisponible',
      'unknown': 'Inconnu',
      'playing': 'Lecture',
      'paused': 'En pause',
      'idle': 'Inactif',
      'home': 'Présent',
      'not_home': 'Absent'
    };
    return map[state] || state;
  };

  // Caching des derniers états connus
  useEffect(() => {
    if (!entities) return;
    
    const cache = JSON.parse(localStorage.getItem('maya_last_known_states') || '{}');
    let hasChanges = false;
    
    Object.keys(entities).forEach(id => {
      const state = (entities[id].state || '').toLowerCase();
      if (state && state !== 'unknown' && state !== 'unavailable') {
        if (cache[id] !== state) {
          cache[id] = state;
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      localStorage.setItem('maya_last_known_states', JSON.stringify(cache));
      setLastKnownStates(cache);
    } else if (Object.keys(lastKnownStates).length === 0 && Object.keys(cache).length > 0) {
      // Initital load
      setLastKnownStates(cache);
    }
  }, [entities]);

  useEffect(() => {
    const loadPinned = () => {
      const saved = localStorage.getItem('maya_dashboard_entities');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            const migrated = {};
            parsed.forEach(id => { migrated[id] = 'Général'; });
            setPinnedEntities(migrated);
          } else {
            setPinnedEntities(parsed);
          }
        } catch (e) {
          console.error(e);
        }
      }
    };

    const loadCustomData = () => {
      const savedNames = localStorage.getItem('maya_custom_names');
      if (savedNames) {
        try {
          setCustomNames(JSON.parse(savedNames));
        } catch (e) {}
      }
      const savedIcons = localStorage.getItem('maya_custom_icons');
      if (savedIcons) {
        try {
          setCustomIcons(JSON.parse(savedIcons));
        } catch (e) {}
      }
    };

    loadPinned();
    loadCustomData();
    
    window.addEventListener('maya_dashboard_updated', loadPinned);
    window.addEventListener('maya_dashboard_updated', loadCustomData);
    
    return () => {
      window.removeEventListener('maya_dashboard_updated', loadPinned);
      window.removeEventListener('maya_dashboard_updated', loadCustomData);
    };
  }, []);

  // Helper pour obtenir l'état d'une entité
  const getEntity = (id) => entities[id];
  const getState = (id) => entities[id]?.state || 'indisponible';
  const getAttr = (id, attr) => entities[id]?.attributes?.[attr];
  const isOn = (id) => getState(id) === 'on';

  // --- Gestion des Actions ---
  const toggleLight = () => callService('light', 'toggle', { entity_id: ENTITIES.light });
  const toggleLock = () => callService('lock', getState(ENTITIES.lock) === 'locked' ? 'unlock' : 'lock', { entity_id: ENTITIES.lock });
  const setAlarm = (state) => {
    if (state === 'disarmed') callService('alarm_control_panel', 'alarm_disarm', { entity_id: ENTITIES.alarm });
    else callService('alarm_control_panel', `alarm_${state}`, { entity_id: ENTITIES.alarm });
  };
  const toggleMedia = () => callService('media_player', 'media_play_pause', { entity_id: ENTITIES.media_player });
  const setTemperature = (temp) => callService('climate', 'set_temperature', { entity_id: ENTITIES.climate, temperature: temp });
  const toggleCover = (action) => callService('cover', action === 'open' ? 'open_cover' : 'close_cover', { entity_id: ENTITIES.cover });

  // Variables calculées depuis HA
  const lightState = isOn(ENTITIES.light);
  const alarmState = getState(ENTITIES.alarm); // disarmed, armed_home, armed_away, etc.
  const isLocked = getState(ENTITIES.lock) === 'locked';
  const currentTemp = getAttr(ENTITIES.climate, 'temperature') || 21;
  const isMediaPlaying = getState(ENTITIES.media_player) === 'playing';

  return (
    <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
      <div style={{ 
        padding: '0.75rem 1rem', 
        borderBottom: '1px solid var(--glass-border)',
        background: 'rgba(0,0,0,0.2)',
        flexShrink: 0,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h2 style={{ fontSize: '1.1rem', color: 'var(--accent-teal)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Mes Pièces
        </h2>
        {/* Indicateur de connexion */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.8rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {connected ? (
              <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)' }}></span> HA Connecté</>
            ) : (
              <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-red)' }}></span> HA Déconnecté</>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {tuyaStatus === 'configured' ? (
              <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)' }}></span> Tuya Actif</>
            ) : tuyaStatus === 'missing_keys' ? (
              <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-gold)' }}></span> Tuya (Clés manquantes)</>
            ) : tuyaStatus === 'error' ? (
              <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-red)' }}></span> Tuya (Backend HS)</>
            ) : (
              <><span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--text-secondary)' }}></span> Tuya...</>
            )}
          </div>
        </div>
      </div>

      {(error || tuyaError) && (
        <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.2)', borderBottom: '1px solid var(--accent-red)', color: 'var(--accent-red)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {error && <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertCircle size={20} /> {error}</div>}
          {tuyaError && <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><AlertCircle size={20} /> [Tuya] {tuyaError}</div>}
        </div>
      )}

      {/* Mes Appareils Dynamiques par Pièce - Affichage en Carrés */}
      {Object.keys(pinnedEntities).length > 0 && (() => {
        const groupedRooms = Object.entries(pinnedEntities).reduce((acc, [entityId, room]) => {
          if (!acc[room]) acc[room] = [];
          acc[room].push(entityId);
          return acc;
        }, {});

        return (
          <div style={{ padding: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
            {Object.entries(groupedRooms).map(([room, entityIds]) => {
              // Compter les entités actives dans cette pièce
              const activeCount = entityIds.filter(id => {
                const state = (entities[id]?.state || (lastKnownStates[id] || 'unknown')).toLowerCase();
                return state === 'on' || state === 'open' || state === 'playing' || state === 'opening';
              }).length;

              const getRoomStyle = (roomName) => {
                const name = roomName.toLowerCase();
                if (name.includes('bureau')) return { icon: Briefcase, color: 'var(--accent-purple)' };
                if (name.includes('bain') || name.includes('eau')) return { icon: Bath, color: 'var(--accent-cyan)' };
                if (name.includes('cuisine')) return { icon: Coffee, color: 'var(--accent-yellow)' };
                if (name.includes('salon') || name.includes('séjour')) return { icon: Sofa, color: 'var(--accent-red)' };
                if (name.includes('chambre')) return { icon: BedDouble, color: 'var(--accent-blue)' };
                if (name.includes('ext') || name.includes('jardin')) return { icon: TreePine, color: 'var(--accent-green)' };
                if (name.includes('garage')) return { icon: Car, color: 'var(--text-secondary)' };
                return { icon: Home, color: 'var(--accent-cyan)' };
              };

              const { icon: RoomIcon, color: roomColor } = getRoomStyle(room);

              return (
                <div 
                  key={room} 
                  className="glass-panel"
                  style={{
                    padding: '1rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    cursor: 'pointer',
                    background: activeCount > 0 ? `color-mix(in srgb, ${roomColor} 15%, transparent)` : `color-mix(in srgb, ${roomColor} 5%, transparent)`,
                    border: activeCount > 0 ? `1px solid color-mix(in srgb, ${roomColor} 50%, transparent)` : `1px solid color-mix(in srgb, ${roomColor} 20%, transparent)`,
                    boxShadow: activeCount > 0 ? `0 0 15px color-mix(in srgb, ${roomColor} 20%, transparent)` : 'none',
                    transition: 'all 0.3s',
                    minHeight: '180px' // Pour s'assurer qu'elles aient une belle hauteur comme les autres
                  }}
                  onClick={() => setActiveRoom({ name: room, entityIds })}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                    <RoomIcon size={32} color={roomColor} style={{ filter: activeCount > 0 ? `drop-shadow(0 0 5px ${roomColor})` : 'none', transition: 'all 0.3s' }} />
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{room}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {entityIds.length} appareil{entityIds.length > 1 ? 's' : ''}
                      </div>
                      {activeCount > 0 && (
                        <div style={{ fontSize: '0.8rem', color: roomColor, fontWeight: 600 }}>
                          {activeCount} actif{activeCount > 1 ? 's' : ''}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })()}

      {/* Pop-up Modale pour la pièce sélectionnée */}
      {activeRoom && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '2rem'
        }} onClick={() => setActiveRoom(null)}>
          <div 
            className="glass-panel"
            style={{ 
              width: '100%', 
              maxWidth: '800px', 
              maxHeight: '80vh', 
              display: 'flex', 
              flexDirection: 'column',
              overflow: 'hidden',
              background: 'rgba(15, 23, 42, 0.95)',
              border: '1px solid var(--glass-border)'
            }}
            onClick={(e) => e.stopPropagation()} // empêche la fermeture en cliquant dans la modale
          >
            {/* Header de la modale */}
            <div style={{
              padding: '1.5rem',
              borderBottom: '1px solid var(--glass-border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'rgba(0, 0, 0, 0.2)'
            }}>
              <h2 style={{ margin: 0, color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                Pièce : {activeRoom.name}
              </h2>
              <button 
                onClick={() => setActiveRoom(null)}
                style={{
                  background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer',
                  padding: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <X size={24} />
              </button>
            </div>

            {/* Contenu de la modale avec les entités */}
            <div style={{ 
              padding: '1.5rem', 
              overflowY: 'auto',
              display: 'grid', 
              gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', 
              gap: '1rem'
            }}>
              {activeRoom.entityIds.map(entityId => {
                const entity = entities[entityId];
                if (!entity) return null;
                
                const domain = entityId.split('.')[0];
                let state = (entity.state || 'unknown').toLowerCase();
                
                // Récupérer le dernier état connu si inconnu
                if (state === 'unknown' || state === 'unavailable') {
                  state = (lastKnownStates[entityId] || 'inconnu').toLowerCase();
                }

                const name = customNames[entityId] || entity.attributes?.friendly_name || entityId;
                const isOn = state === 'on' || state === 'open' || state === 'playing' || state === 'opening';

                const handleToggle = () => {
                  if (domain !== 'cover') {
                    callService(domain, 'toggle', { entity_id: entityId });
                  }
                };

                // Logique des icônes intelligentes
                const getSmartIcon = () => {
                  const customId = customIcons[entityId];
                  if (customId && customId !== 'default') {
                    const iconMap = {
                      'lightbulb': <Lightbulb size={32} color={isOn ? "var(--accent-gold)" : "var(--text-secondary)"} />,
                      'plug': <Zap size={32} color={isOn ? "var(--accent-teal)" : "var(--text-secondary)"} />,
                      'tv': <Tv size={32} color={isOn ? "var(--accent-teal)" : "var(--text-secondary)"} />,
                      'fan': <Fan size={32} color={isOn ? "var(--accent-blue)" : "var(--text-secondary)"} />,
                      'hood': <Wind size={32} color={isOn ? "var(--accent-teal)" : "var(--text-secondary)"} />,
                      'thermometer': <ThermometerSun size={32} color={isOn ? "var(--accent-red)" : "var(--text-secondary)"} />,
                      'lock': <Lock size={32} color={isOn ? "var(--accent-red)" : "var(--text-secondary)"} />,
                      'door': <DoorClosed size={32} color={isOn ? "var(--accent-blue)" : "var(--text-secondary)"} />,
                      'window': <AppWindow size={32} color={isOn ? "var(--accent-blue)" : "var(--text-secondary)"} />,
                      'speaker': <Speaker size={32} color={isOn ? "var(--accent-purple)" : "var(--text-secondary)"} />,
                      'monitor': <Monitor size={32} color={isOn ? "var(--accent-cyan)" : "var(--text-secondary)"} />,
                      'router': <Wifi size={32} color={isOn ? "var(--accent-cyan)" : "var(--text-secondary)"} />,
                      'shield': <ShieldAlert size={32} color={isOn ? "var(--accent-red)" : "var(--text-secondary)"} />,
                      'activity': <Activity size={32} color={isOn ? "var(--accent-red)" : "var(--text-secondary)"} />,
                      'droplets': <Activity size={32} color={isOn ? "var(--accent-cyan)" : "var(--text-secondary)"} />,
                      'flame': <ThermometerSun size={32} color={isOn ? "var(--accent-red)" : "var(--text-secondary)"} />,
                      'blinds': <Blinds size={32} color={isOn ? "var(--accent-blue)" : "var(--text-secondary)"} />,
                      'bed': <BedDouble size={32} color={isOn ? "var(--accent-blue)" : "var(--text-secondary)"} />,
                      'sofa': <Sofa size={32} color={isOn ? "var(--accent-red)" : "var(--text-secondary)"} />,
                      'car': <Car size={32} color={isOn ? "var(--text-secondary)" : "var(--text-secondary)"} />,
                      'coffee': <Coffee size={32} color={isOn ? "var(--accent-gold)" : "var(--text-secondary)"} />
                    };
                    const colorMap = {
                      'lightbulb': 'var(--accent-gold)', 'plug': 'var(--accent-teal)', 'tv': 'var(--accent-teal)', 'fan': 'var(--accent-blue)', 'hood': 'var(--accent-teal)', 'thermometer': 'var(--accent-red)', 'lock': 'var(--accent-red)', 'door': 'var(--accent-blue)', 'window': 'var(--accent-blue)', 'speaker': 'var(--accent-purple)', 'monitor': 'var(--accent-cyan)', 'router': 'var(--accent-cyan)', 'shield': 'var(--accent-red)', 'activity': 'var(--accent-red)', 'droplets': 'var(--accent-cyan)', 'flame': 'var(--accent-red)', 'blinds': 'var(--accent-blue)', 'bed': 'var(--accent-blue)', 'sofa': 'var(--accent-red)', 'car': 'var(--text-secondary)', 'coffee': 'var(--accent-gold)'
                    };
                    if (iconMap[customId]) {
                      return { icon: iconMap[customId], color: colorMap[customId] || 'var(--text-primary)' };
                    }
                  }

                  const lName = name.toLowerCase();
                  
                  if (lName.includes('pc') || lName.includes('ordinateur') || lName.includes('mac')) {
                    return { icon: <Monitor size={32} color={isOn ? "var(--accent-cyan)" : "var(--text-secondary)"} />, color: 'var(--accent-cyan)' };
                  }
                  if (lName.includes('tv') || lName.includes('télé') || lName.includes('television')) {
                    return { icon: <Tv size={32} color={isOn ? "var(--accent-teal)" : "var(--text-secondary)"} />, color: 'var(--accent-teal)' };
                  }
                  if (lName.includes('ventilateur') || lName.includes('fan')) {
                    return { icon: <Fan size={32} color={isOn ? "var(--accent-blue)" : "var(--text-secondary)"} />, color: 'var(--accent-blue)' };
                  }
                  if (lName.includes('hotte') || lName.includes('hood')) {
                    return { icon: <Wind size={32} color={isOn ? "var(--accent-teal)" : "var(--text-secondary)"} />, color: 'var(--accent-teal)' };
                  }
                  if (lName.includes('enceinte') || lName.includes('sonos') || lName.includes('echo') || lName.includes('musique')) {
                    return { icon: <Speaker size={32} color={isOn ? "var(--accent-purple)" : "var(--text-secondary)"} />, color: 'var(--accent-purple)' };
                  }
                  if (lName.includes('wifi') || lName.includes('routeur') || lName.includes('box')) {
                    return { icon: <Wifi size={32} color={isOn ? "var(--accent-cyan)" : "var(--text-secondary)"} />, color: 'var(--accent-cyan)' };
                  }
                  if (lName.includes('serveur') || lName.includes('nas')) {
                    return { icon: <Server size={32} color={isOn ? "var(--accent-cyan)" : "var(--text-secondary)"} />, color: 'var(--accent-cyan)' };
                  }
                  if (lName.includes('cafeti') || lName.includes('coffee') || lName.includes('machine à café')) {
                    return { icon: <Coffee size={32} color={isOn ? "var(--accent-gold)" : "var(--text-secondary)"} />, color: 'var(--accent-gold)' };
                  }

                  // Fallbacks par domaine
                  if (domain === 'light') return { icon: <Lightbulb size={32} color={isOn ? "var(--accent-gold)" : "var(--text-secondary)"} />, color: 'var(--accent-gold)' };
                  if (domain === 'switch') return { icon: <Zap size={32} color={isOn ? "var(--accent-teal)" : "var(--text-secondary)"} />, color: 'var(--accent-teal)' };
                  if (domain === 'climate') return { icon: <ThermometerSun size={32} color={state !== 'off' ? "var(--accent-red)" : "var(--text-secondary)"} />, color: 'var(--accent-red)' };
                  if (domain === 'cover') return { icon: <Blinds size={32} color={isOn ? "var(--accent-blue)" : "var(--text-secondary)"} />, color: 'var(--accent-blue)' };
                  if (domain === 'sensor') return { icon: <Activity size={32} color="var(--text-primary)" />, color: 'var(--text-primary)' };
                  if (domain === 'binary_sensor') return { icon: isOn ? <Eye size={32} color="var(--accent-red)" /> : <EyeOff size={32} color="var(--text-secondary)" />, color: 'var(--accent-red)' };
                  
                  return { icon: <Activity size={32} color="var(--text-primary)" />, color: 'var(--text-primary)' };
                };

                const { icon, color: colorOn } = getSmartIcon();
                const isActionable = ['light', 'switch', 'cover', 'lock', 'media_player', 'alarm_control_panel'].includes(domain);

                return (
                  <div key={entityId} className="glass-panel" 
                    style={{ 
                      padding: '1rem', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      justifyContent: 'space-between',
                      background: isOn && isActionable && domain !== 'cover' ? `rgba(255, 255, 255, 0.1)` : 'var(--glass-bg)',
                      border: isOn && isActionable && domain !== 'cover' ? `1px solid ${colorOn}` : '1px solid var(--glass-border)',
                      cursor: isActionable && domain !== 'cover' ? 'pointer' : 'default',
                      transition: 'all 0.3s',
                      aspectRatio: '1' // Format un peu plus compact dans la modale
                    }} 
                    onClick={isActionable && domain !== 'cover' ? handleToggle : undefined}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', margin: 'auto', width: '100%' }}>
                      {icon}
                      <div style={{ textAlign: 'center', width: '100%' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                          {name}
                        </div>
                        {domain === 'cover' ? (
                          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', width: '100%', justifyContent: 'center' }}>
                             <button onClick={(e) => { e.stopPropagation(); callService('cover', 'open_cover', {entity_id: entityId}); callService('cover', 'set_cover_position', {entity_id: entityId, position: 100}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-primary)' }} title="Ouvrir">▲</button>
                             <button onClick={(e) => { e.stopPropagation(); callService('cover', 'stop_cover', {entity_id: entityId}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-primary)' }} title="Stop">■</button>
                             <button onClick={(e) => { e.stopPropagation(); callService('cover', 'close_cover', {entity_id: entityId}); callService('cover', 'set_cover_position', {entity_id: entityId, position: 0}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-primary)' }} title="Fermer">▼</button>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.8rem', color: isActionable && isOn ? colorOn : 'var(--text-secondary)', textTransform: 'capitalize' }}>
                            {translateState(state)}{entity.attributes?.unit_of_measurement ? ` ${entity.attributes.unit_of_measurement}` : ''}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WidgetGrid;
