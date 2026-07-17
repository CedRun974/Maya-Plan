import React, { useState, useEffect, useRef } from 'react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { loadFloorplanImage } from '../utils/indexedDB';
import { X, Power, Layers, Lightbulb, Plug, Tv, Fan, Thermometer, Lock, DoorClosed, AppWindow, Speaker, Monitor, Router, ShieldAlert, Activity, Droplets, Flame, Blinds, Bed, Sofa, Car, Wind, Coffee } from 'lucide-react';

const ICON_COMPONENTS = {
  'default': Power,
  'lightbulb': Lightbulb,
  'plug': Plug,
  'tv': Tv,
  'fan': Fan,
  'hood': Wind,
  'thermometer': Thermometer,
  'lock': Lock,
  'door': DoorClosed,
  'window': AppWindow,
  'speaker': Speaker,
  'monitor': Monitor,
  'router': Router,
  'shield': ShieldAlert,
  'activity': Activity,
  'droplets': Droplets,
  'flame': Flame,
  'blinds': Blinds,
  'bed': Bed,
  'sofa': Sofa,
  'car': Car,
  'coffee': Coffee
};

const FloorplanView = ({ floors, activeFloorId }) => {
  const { entities, callService } = useHomeAssistant();
  
  const [image, setImage] = useState(null);
  
  const [roomCoords, setRoomCoords] = useState({});
  const [deviceCoords, setDeviceCoords] = useState([]);
  const [pinnedEntities, setPinnedEntities] = useState({});
  const [customNames, setCustomNames] = useState({});
  const [customIcons, setCustomIcons] = useState({});
  const [activeRoom, setActiveRoom] = useState(null);
  const [activeEntityPopup, setActiveEntityPopup] = useState(null);
  
  const [imgSize, setImgSize] = useState({ width: 0, height: 0 });
  const imageRef = useRef(null);

  useEffect(() => {
    if (!imageRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        setImgSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height
        });
      }
    });
    observer.observe(imageRef.current);
    return () => observer.disconnect();
  }, [image, activeFloorId]);

  useEffect(() => {
    // Load active image
    loadFloorplanImage(activeFloorId).then(base64 => {
      setImage(base64 || null);
    }).catch(console.error);

    // Load coordinates and mapping
    const savedCoords = localStorage.getItem('maya_floorplan_coords');
    if (savedCoords) setRoomCoords(JSON.parse(savedCoords));

    const savedEntities = localStorage.getItem('maya_dashboard_entities');
    if (savedEntities) setPinnedEntities(JSON.parse(savedEntities));

    const savedNames = localStorage.getItem('maya_custom_names');
    if (savedNames) setCustomNames(JSON.parse(savedNames));

    const savedIcons = localStorage.getItem('maya_custom_icons');
    if (savedIcons) setCustomIcons(JSON.parse(savedIcons));

    const savedDevices = localStorage.getItem('maya_floorplan_devices');
    if (savedDevices) setDeviceCoords(JSON.parse(savedDevices));

    const handleUpdate = () => {
      loadFloorplanImage(activeFloorId).then(base64 => { setImage(base64 || null); });
      
      const c = localStorage.getItem('maya_floorplan_coords');
      if (c) setRoomCoords(JSON.parse(c));
      const e = localStorage.getItem('maya_dashboard_entities');
      if (e) setPinnedEntities(JSON.parse(e));
      const n = localStorage.getItem('maya_custom_names');
      if (n) setCustomNames(JSON.parse(n));
      const ic = localStorage.getItem('maya_custom_icons');
      if (ic) setCustomIcons(JSON.parse(ic));
      const d = localStorage.getItem('maya_floorplan_devices');
      if (d) setDeviceCoords(JSON.parse(d));
    };

    window.addEventListener('maya_floorplan_updated', handleUpdate);
    window.addEventListener('maya_dashboard_updated', handleUpdate);
    return () => {
      window.removeEventListener('maya_floorplan_updated', handleUpdate);
      window.removeEventListener('maya_dashboard_updated', handleUpdate);
    };
  }, [activeFloorId]);

  // Compute if it's night
  const sunState = entities['sun.sun']?.state;
  const isNight = sunState === 'below_horizon';

  if (!image && floors.length <= 1) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        <Layers size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
        <h2>Aucun plan configuré</h2>
        <p>Allez dans les Paramètres &gt; Plan 3D pour uploader votre plan.</p>
      </div>
    );
  }

  // Calculate grouped rooms
  const groupedRooms = Object.entries(pinnedEntities).reduce((acc, [entityId, room]) => {
    if (!acc[room]) acc[room] = [];
    acc[room].push(entityId);
    return acc;
  }, {});

  const getRoomPoints = (roomData) => {
    if (Array.isArray(roomData)) return { floorId: 'default', points: roomData };
    if (roomData && roomData.floorId) return roomData;
    if (roomData && typeof roomData.x !== 'undefined') return { floorId: 'default', points: [roomData] };
    return { floorId: 'default', points: [] };
  };

  const activeDomain = activeEntityPopup ? activeEntityPopup.split('.')[0] : null;
  const isMediaOpen = activeDomain === 'media_player';

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#000' }}>
      
      {/* Main Container */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 0, transition: 'all 0.3s ease' }}>
        {!image ? (
          <div style={{ color: 'var(--text-secondary)' }}>Aucune image pour cet étage.</div>
        ) : (
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}>
            
            {/* Main Floorplan Image */}
            <img 
              ref={imageRef}
              src={image} 
              alt="Floorplan" 
              style={{ 
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: `translate(-50%, ${activeFloorId === 'default' ? '-45%' : '-48%'})`,
                width: '100%', 
                height: 'auto', 
                display: 'block',
                filter: isNight ? 'brightness(0.4) contrast(1.2)' : 'none',
                transition: 'filter 2s ease'
              }} 
            />

            {/* OVERLAY */}
            {imgSize.width > 0 && (
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: `translate(-50%, ${activeFloorId === 'default' ? '-45%' : '-48%'})`, width: imgSize.width, height: imgSize.height, pointerEvents: 'none' }}>
                {/* SVG Polygon Overlay */}
                <svg 
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 10, pointerEvents: 'none' }}
                  viewBox="0 0 100 100" 
                  preserveAspectRatio="none"
                >
                  {/* SVG Filters & Gradients */}
                  <defs>
                    <radialGradient id="lightHalo" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="rgba(255, 220, 100, 0.7)" />
                      <stop offset="50%" stopColor="rgba(255, 220, 100, 0.3)" />
                      <stop offset="100%" stopColor="rgba(255, 220, 100, 0)" />
                    </radialGradient>
                    
                    <filter id="maskBlur" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="1.5" />
                    </filter>
                    
                    {/* Create a mask for each room polygon so halos don't have hard edges */}
                    {Object.entries(roomCoords).map(([room, data]) => {
                      const roomData = getRoomPoints(data);
                      if (roomData.floorId !== activeFloorId) return null;
                      const coords = roomData.points;
                      if (coords.length <= 1) return null;
                      const pointsStr = coords.map(p => `${p.x},${p.y}`).join(' ');
                      const safeRoomId = room.replace(/[^a-zA-Z0-9]/g, '');
                      return (
                        <mask id={`mask-${safeRoomId}`} key={`mask-${room}`}>
                          <polygon points={pointsStr} fill="white" filter="url(#maskBlur)" />
                        </mask>
                      );
                    })}
                  </defs>

                  {/* Draw Room Polygons (Clickable Hit Areas) and Light Halos */}
                  {Object.entries(roomCoords).map(([room, data]) => {
                    const roomData = getRoomPoints(data);
                    if (roomData.floorId !== activeFloorId) return null;

                    const entityIds = groupedRooms[room] || [];
                    const safeRoomId = room.replace(/[^a-zA-Z0-9]/g, '');
                    const coords = roomData.points;
                    
                    if (coords.length === 1) {
                      // Fallback for single point room
                      const isLit = entityIds.some(id => {
                        const domain = id.split('.')[0];
                        const iconId = customIcons[id] || 'default';
                        const isLightLike = domain === 'light' || iconId === 'lightbulb';
                        return isLightLike && entities[id]?.state === 'on';
                      });
                      return (
                        <g key={room} onClick={() => setActiveRoom({ name: room, entityIds })} style={{ cursor: 'pointer', pointerEvents: 'all' }}>
                          {isLit && <circle cx={coords[0].x} cy={coords[0].y} r="15" fill="url(#lightHalo)" />}
                          <circle cx={coords[0].x} cy={coords[0].y} r="5" fill="transparent" />
                        </g>
                      );
                    }

                    const pointsStr = coords.map(p => `${p.x},${p.y}`).join(' ');

                    return (
                      <g key={room}>
                        {/* Halos for active lights in this room */}
                        {entityIds.map(id => {
                          const domain = id.split('.')[0];
                          const iconId = customIcons[id] || 'default';
                          const isLightLike = domain === 'light' || iconId === 'lightbulb';
                          if (!isLightLike) return null;
                          if (entities[id]?.state !== 'on') return null;
                          
                          const dev = deviceCoords.find(d => d.entityId === id && d.floorId === activeFloorId);
                          if (!dev) return null;

                          return (
                            <circle 
                              key={`halo-${id}`}
                              cx={dev.x} 
                              cy={dev.y} 
                              r="25"
                              fill="url(#lightHalo)"
                              mask={`url(#mask-${safeRoomId})`}
                              style={{ mixBlendMode: 'screen', pointerEvents: 'none', transition: 'opacity 0.5s ease' }}
                            />
                          );
                        })}

                        {/* Interactive invisible polygon for the room */}
                        <polygon 
                          points={pointsStr}
                          onClick={() => setActiveRoom({ name: room, entityIds })}
                          style={{
                            cursor: 'pointer',
                            fill: 'transparent',
                            pointerEvents: 'all'
                          }}
                        />
                      </g>
                    );
                  })}
                </svg>

                {/* Placed Interactive Devices */}
                {deviceCoords.filter(d => d.floorId === activeFloorId).map(dev => {
                  const entity = entities[dev.entityId];
                  if (!entity) return null;

                  const domain = dev.entityId.split('.')[0];
                  const state = (entity.state || 'unknown').toLowerCase();
                  const isOn = state === 'on' || state === 'open' || state === 'playing' || state === 'opening' || state.startsWith('armed') || state === 'pending' || state === 'triggered';
                  const isActionable = ['light', 'switch', 'cover', 'lock', 'media_player', 'alarm_control_panel'].includes(domain);

                  const iconId = customIcons[dev.entityId] || 'default';
                  let IconComponent = ICON_COMPONENTS[iconId] || Power;
                  
                  // Fallbacks if auto
                  if (iconId === 'default') {
                    if (domain === 'light') IconComponent = Lightbulb;
                    if (domain === 'switch') IconComponent = Plug;
                    if (domain === 'cover') IconComponent = AppWindow;
                    if (domain === 'media_player') IconComponent = Speaker;
                    if (domain === 'climate') IconComponent = Thermometer;
                  }

                  const handleToggle = (e) => {
                    e.stopPropagation();
                    if (!isActionable) return;
                    if (domain === 'cover' || domain === 'media_player' || domain === 'alarm_control_panel') {
                      setActiveEntityPopup(prev => prev === dev.entityId ? null : dev.entityId);
                    } else {
                      callService(domain, 'toggle', { entity_id: dev.entityId });
                    }
                  };

                  const isSensor = domain === 'sensor';

                  return (
                    <div key={dev.id} 
                      onClick={handleToggle}
                      title={customNames[dev.entityId] || entity.attributes?.friendly_name || dev.entityId}
                      style={{
                        position: 'absolute', left: `${dev.x}%`, top: `${dev.y}%`, transform: 'translate(-50%, -50%)',
                        zIndex: 20,
                        background: isOn && !isSensor ? 'var(--accent-gold)' : 'rgba(15, 23, 42, 0.9)', 
                        border: `1px solid ${isOn && !isSensor ? 'var(--accent-gold)' : 'var(--glass-border)'}`, 
                        padding: isSensor ? '0.2rem 0.6rem' : '0.4rem', 
                        borderRadius: isSensor ? '12px' : '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', 
                        boxShadow: isOn && !isSensor ? '0 0 15px rgba(245, 158, 11, 0.6)' : '0 4px 12px rgba(0,0,0,0.5)', 
                        pointerEvents: 'all',
                        cursor: isActionable ? 'pointer' : 'default',
                        color: isOn && !isSensor ? '#000' : 'var(--text-primary)',
                        transition: 'all 0.3s',
                        whiteSpace: 'nowrap'
                      }}>
                      {isSensor ? (
                        <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                          {state} {entity.attributes?.unit_of_measurement || ''}
                        </span>
                      ) : (
                        <IconComponent size={20} />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Media Sidebar */}
      {isMediaOpen && import.meta.env.VITE_SPOTIFY_MUSIQUE_URI && (
        <div style={{ width: '100%', height: '80px', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', borderTop: '1px solid rgba(255,255,255,0.05)', zIndex: 10 }}>
           <iframe 
             style={{ borderRadius: '0', display: 'block' }} 
             src={import.meta.env.VITE_SPOTIFY_MUSIQUE_URI.replace('/intl-fr/', '/').replace('/track/', '/embed/track/')} 
             width="100%" 
             height="80" 
             frameBorder="0" 
             allowFullScreen="" 
             allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" 
             loading="lazy"
           ></iframe>
        </div>
      )}

      {/* Simple Room Modal */}
      {activeRoom && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0, 0, 0, 0.7)',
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
              maxWidth: '600px', 
              maxHeight: '80vh', 
              display: 'flex', 
              flexDirection: 'column',
              overflow: 'hidden',
              background: 'rgba(15, 23, 42, 0.95)',
              border: '1px solid var(--glass-border)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0, 0, 0, 0.2)' }}>
              <h2 style={{ margin: 0, color: 'var(--accent-cyan)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                Pièce : {activeRoom.name}
              </h2>
              <button onClick={() => setActiveRoom(null)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                <X size={24} />
              </button>
            </div>

            <div style={{ padding: '1.5rem', overflowY: 'auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' }}>
              {activeRoom.entityIds.map(entityId => {
                const entity = entities[entityId];
                if (!entity) return null;
                
                const domain = entityId.split('.')[0];
                const state = (entity.state || 'unknown').toLowerCase();
                const name = customNames[entityId] || entity.attributes?.friendly_name || entityId;
                const isOn = state === 'on' || state === 'open' || state === 'playing' || state === 'opening' || state.startsWith('armed') || state === 'pending' || state === 'triggered';
                const isActionable = ['light', 'switch', 'cover', 'lock', 'media_player', 'alarm_control_panel'].includes(domain);

                const handleToggle = () => {
                  if (domain === 'cover') {
                    if (state === 'opening' || state === 'closing') {
                      callService(domain, 'stop_cover', { entity_id: entityId });
                    } else {
                      const action = (state === 'open' || state === 'on') ? 'close_cover' : 'open_cover';
                      if (entity.attributes && typeof entity.attributes.current_position !== 'undefined') {
                        callService(domain, 'set_cover_position', { entity_id: entityId, position: action === 'open_cover' ? 100 : 0 });
                      } else {
                        callService(domain, action, { entity_id: entityId });
                      }
                    }
                  } else {
                    callService(domain, 'toggle', { entity_id: entityId });
                  }
                };

                const iconIdModal = customIcons[entityId] || 'default';
                let ModalIconComponent = ICON_COMPONENTS[iconIdModal] || Power;
                if (iconIdModal === 'default') {
                  if (domain === 'light') ModalIconComponent = Lightbulb;
                  if (domain === 'switch') ModalIconComponent = Plug;
                  if (domain === 'cover') ModalIconComponent = AppWindow;
                  if (domain === 'media_player') ModalIconComponent = Speaker;
                  if (domain === 'climate') ModalIconComponent = Thermometer;
                }

                return (
                  <div key={entityId} className="glass-panel" 
                    style={{ 
                      padding: '1rem', 
                      display: 'flex', 
                      flexDirection: 'column', 
                      justifyContent: 'space-between',
                      background: isOn && isActionable && domain !== 'cover' && domain !== 'alarm_control_panel' ? `rgba(16, 185, 129, 0.1)` : 'var(--glass-bg)',
                      border: isOn && isActionable && domain !== 'cover' && domain !== 'alarm_control_panel' ? `1px solid var(--accent-green)` : '1px solid var(--glass-border)',
                      cursor: isActionable && domain !== 'cover' && domain !== 'alarm_control_panel' ? 'pointer' : 'default',
                      transition: 'all 0.3s',
                      aspectRatio: '1'
                    }} 
                    onClick={isActionable && domain !== 'cover' && domain !== 'alarm_control_panel' ? handleToggle : undefined}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', margin: 'auto', width: '100%' }}>
                      <ModalIconComponent size={32} color={isOn && domain !== 'cover' ? "var(--accent-green)" : "var(--text-secondary)"} />
                      <div style={{ textAlign: 'center', width: '100%' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
                          {name}
                        </div>
                        {domain === 'cover' ? (
                          <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.5rem', width: '100%', justifyContent: 'center' }}>
                             <button onClick={(e) => { e.stopPropagation(); callService('cover', 'open_cover', {entity_id: entityId}); callService('cover', 'set_cover_position', {entity_id: entityId, position: 100}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'var(--text-primary)' }}>▲</button>
                             <button onClick={(e) => { e.stopPropagation(); callService('cover', 'stop_cover', {entity_id: entityId}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'var(--text-primary)' }}>■</button>
                             <button onClick={(e) => { e.stopPropagation(); callService('cover', 'close_cover', {entity_id: entityId}); callService('cover', 'set_cover_position', {entity_id: entityId, position: 0}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', cursor: 'pointer', color: 'var(--text-primary)' }}>▼</button>
                          </div>
                        ) : domain === 'alarm_control_panel' ? (
                          <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.5rem', width: '100%', justifyContent: 'center' }}>
                             {isOn ? (
                               <button onClick={(e) => { e.stopPropagation(); callService('alarm_control_panel', 'alarm_disarm', {entity_id: entityId}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: '4px', cursor: 'pointer', color: 'white' }}>Désactiver</button>
                             ) : (
                               <>
                                 <button onClick={(e) => { e.stopPropagation(); callService('alarm_control_panel', 'alarm_arm_home', {entity_id: entityId}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(59,130,246,0.2)', border: '1px solid rgba(59,130,246,0.5)', borderRadius: '4px', cursor: 'pointer', color: 'white' }}>Nuit</button>
                                 <button onClick={(e) => { e.stopPropagation(); callService('alarm_control_panel', 'alarm_arm_away', {entity_id: entityId}); }} style={{ flex: 1, padding: '0.4rem 0', background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.5)', borderRadius: '4px', cursor: 'pointer', color: 'white' }}>Abs</button>
                               </>
                             )}
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.8rem', color: isOn ? 'var(--accent-green)' : 'var(--text-secondary)', marginTop: '0.25rem' }}>
                            {state}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              {activeRoom.entityIds.length === 0 && (
                <div style={{ color: 'var(--text-secondary)', gridColumn: '1 / -1', textAlign: 'center', padding: '2rem' }}>
                  Aucun appareil assigné à cette pièce.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Entity specific popup for covers and alarms */}
      {activeEntityPopup && (activeDomain === 'cover' || activeDomain === 'alarm_control_panel') && (() => {
        const entityId = activeEntityPopup;
        const entity = entities[entityId];
        if (!entity) return null;
        
        const domain = entityId.split('.')[0];
        const name = customNames[entityId] || entity.attributes?.friendly_name || entityId;
        const state = (entity.state || 'unknown').toLowerCase();
        const isOn = state === 'on' || state === 'open' || state === 'playing' || state === 'opening' || state.startsWith('armed') || state === 'pending' || state === 'triggered';
        
        const iconId = customIcons[entityId] || 'default';
        let IconComponent = ICON_COMPONENTS[iconId] || AppWindow;
        if (iconId === 'default' && domain === 'cover') IconComponent = AppWindow;
        if (iconId === 'default' && domain === 'alarm_control_panel') IconComponent = Shield;

        return (
          <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(2px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1001,
            padding: '1rem',
            pointerEvents: 'auto'
          }} onClick={() => setActiveEntityPopup(null)}>
            <div 
              className="glass-panel"
              style={{ 
                width: '200px', 
                padding: '1.5rem',
                display: 'flex', 
                flexDirection: 'column',
                alignItems: 'center',
                background: 'rgba(15, 23, 42, 0.95)',
                border: '1px solid var(--glass-border)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
                gap: '1rem',
                position: 'relative'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                onClick={() => setActiveEntityPopup(null)} 
                style={{ position: 'absolute', top: '0.5rem', right: '0.5rem', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>

              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', width: '100%', marginTop: '0.5rem' }}>
                <IconComponent size={36} color={isOn ? "var(--accent-green)" : "var(--text-secondary)"} />
                <div style={{ fontWeight: 600, fontSize: '1.1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%', textAlign: 'center' }}>
                  {name}
                </div>
                
                {domain === 'cover' && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', width: '100%', justifyContent: 'center' }}>
                     <button onClick={(e) => { e.stopPropagation(); callService('cover', 'open_cover', {entity_id: entityId}); callService('cover', 'set_cover_position', {entity_id: entityId, position: 100}); }} style={{ flex: 1, padding: '0.6rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>▲</button>
                     <button onClick={(e) => { e.stopPropagation(); callService('cover', 'stop_cover', {entity_id: entityId}); }} style={{ flex: 1, padding: '0.6rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>■</button>
                     <button onClick={(e) => { e.stopPropagation(); callService('cover', 'close_cover', {entity_id: entityId}); callService('cover', 'set_cover_position', {entity_id: entityId, position: 0}); }} style={{ flex: 1, padding: '0.6rem 0', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '6px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>▼</button>
                  </div>
                )}
                
                {domain === 'alarm_control_panel' && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', width: '100%', justifyContent: 'center' }}>
                     {isOn ? (
                       <button onClick={(e) => { e.stopPropagation(); callService('alarm_control_panel', 'alarm_disarm', {entity_id: entityId}); setActiveEntityPopup(null); }} style={{ flex: 1, padding: '0.6rem 0', background: 'rgba(239,68,68,0.2)', border: '1px solid rgba(239,68,68,0.5)', borderRadius: '6px', cursor: 'pointer', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Désactiver</button>
                     ) : (
                       <>
                         <button onClick={(e) => { e.stopPropagation(); callService('alarm_control_panel', 'alarm_arm_home', {entity_id: entityId}); setActiveEntityPopup(null); }} style={{ flex: 1, padding: '0.6rem 0', background: 'rgba(59,130,246,0.2)', border: '1px solid rgba(59,130,246,0.5)', borderRadius: '6px', cursor: 'pointer', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Nuit</button>
                         <button onClick={(e) => { e.stopPropagation(); callService('alarm_control_panel', 'alarm_arm_away', {entity_id: entityId}); setActiveEntityPopup(null); }} style={{ flex: 1, padding: '0.6rem 0', background: 'rgba(245,158,11,0.2)', border: '1px solid rgba(245,158,11,0.5)', borderRadius: '6px', cursor: 'pointer', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Absent</button>
                       </>
                     )}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default FloorplanView;
