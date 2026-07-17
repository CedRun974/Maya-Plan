import React, { useState, useEffect, useRef } from 'react';
import { Upload, MapPin, Save, Trash2, Check, CornerUpLeft, Plus, MousePointerSquareDashed, Lightbulb, Plug, Tv, Fan, Thermometer, Lock, DoorClosed, AppWindow, Speaker, Power, Wind, Monitor, Router, ShieldAlert, Activity, Droplets, Flame, Blinds, Bed, Sofa, Car, Coffee } from 'lucide-react';
import { saveFloorplanImage, loadFloorplanImage } from '../utils/indexedDB';
import { useHomeAssistant } from './HomeAssistantProvider';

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

const PlanSettings = () => {
  const { entities } = useHomeAssistant();
  const [floors, setFloors] = useState([]);
  const [activeFloorId, setActiveFloorId] = useState('default');
  const [image, setImage] = useState(null);
  const [activeTab, setActiveTab] = useState('rooms'); // 'rooms' | 'devices'
  
  const [roomCoords, setRoomCoords] = useState({});
  const [deviceCoords, setDeviceCoords] = useState([]); // Array of { id, entityId, floorId, x, y }
  const [availableRooms, setAvailableRooms] = useState([]);
  const [pinnedEntities, setPinnedEntities] = useState({});
  const [pinnedEntitiesArray, setPinnedEntitiesArray] = useState([]);
  const [customNames, setCustomNames] = useState({});
  const [customIcons, setCustomIcons] = useState({});
  const [deviceRoomFilter, setDeviceRoomFilter] = useState('all');
  
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [selectedDevice, setSelectedDevice] = useState(null); // entityId
  const [currentPolygon, setCurrentPolygon] = useState([]);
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
    // Load Floors
    const savedFloors = localStorage.getItem('maya_floors');
    let loadedFloors = [{ id: 'default', name: 'Rez-de-chaussée' }];
    if (savedFloors) {
      loadedFloors = JSON.parse(savedFloors);
    }
    setFloors(loadedFloors);

    // Load active image
    loadFloorplanImage(activeFloorId).then(base64 => {
      setImage(base64 || null);
    }).catch(console.error);

    // Load coordinates
    const savedCoords = localStorage.getItem('maya_floorplan_coords');
    if (savedCoords) setRoomCoords(JSON.parse(savedCoords));

    const savedDevices = localStorage.getItem('maya_floorplan_devices');
    if (savedDevices) setDeviceCoords(JSON.parse(savedDevices));

    // Load available rooms & entities
    const pinned = JSON.parse(localStorage.getItem('maya_dashboard_entities') || '{}');
    setPinnedEntities(pinned);
    
    const custom = JSON.parse(localStorage.getItem('maya_custom_rooms') || '[]');
    const DEFAULT_ROOMS = ["Général", "Salon", "Cuisine", "Chambre", "Bureau", "Salle de bain", "Extérieur", "Garage"];
    
    const rooms = new Set([...DEFAULT_ROOMS, ...custom]);
    Object.values(pinned).forEach(r => rooms.add(r));
    setAvailableRooms(Array.from(rooms));
    
    setPinnedEntitiesArray(Object.keys(pinned));

    const names = JSON.parse(localStorage.getItem('maya_custom_names') || '{}');
    setCustomNames(names);

    const icons = JSON.parse(localStorage.getItem('maya_custom_icons') || '{}');
    setCustomIcons(icons);

  }, [activeFloorId]);

  const handleAddFloor = () => {
    const name = prompt("Nom du nouvel étage (ex: Étage 1, Garage) :");
    if (name && name.trim()) {
      const newId = 'floor_' + Date.now();
      const newFloors = [...floors, { id: newId, name: name.trim() }];
      setFloors(newFloors);
      localStorage.setItem('maya_floors', JSON.stringify(newFloors));
      setActiveFloorId(newId);
    }
  };

  const handleRemoveFloor = (idToRemove) => {
    if (floors.length === 1) {
      alert("Vous ne pouvez pas supprimer le seul étage.");
      return;
    }
    if (window.confirm("Supprimer cet étage et son image ? Ses pièces seront détachées.")) {
      const newFloors = floors.filter(f => f.id !== idToRemove);
      setFloors(newFloors);
      localStorage.setItem('maya_floors', JSON.stringify(newFloors));
      if (activeFloorId === idToRemove) {
        setActiveFloorId(newFloors[0].id);
      }
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const base64 = event.target.result;
      setImage(base64);
      await saveFloorplanImage(base64, activeFloorId);
      window.dispatchEvent(new Event('maya_floorplan_updated'));
    };
    reader.readAsDataURL(file);
  };

  const handleImageClick = (e) => {
    if (!imageRef.current) return;
    const rawX = (e.nativeEvent.offsetX / e.target.width) * 100;
    const rawY = (e.nativeEvent.offsetY / e.target.height) * 100;

    let finalX = rawX;
    let finalY = rawY;
    const SNAP_THRESHOLD = 1.5; // 1.5% distance for snapping

    const trySnap = (targetX, targetY) => {
      if (Math.abs(targetX - rawX) < SNAP_THRESHOLD) finalX = targetX;
      if (Math.abs(targetY - rawY) < SNAP_THRESHOLD) finalY = targetY;
    };

    // Magnétisme avec les appareils existants
    deviceCoords.filter(d => d.floorId === activeFloorId).forEach(d => trySnap(d.x, d.y));

    // Magnétisme avec les murs (pour faire des pièces bien droites)
    if (activeTab === 'rooms') {
      currentPolygon.forEach(p => trySnap(p.x, p.y));
      Object.values(roomCoords).forEach(data => {
        const rData = getRoomPoints(data);
        if (rData.floorId === activeFloorId) {
          rData.points.forEach(p => trySnap(p.x, p.y));
        }
      });
    }

    if (activeTab === 'rooms' && selectedRoom) {
      setCurrentPolygon([...currentPolygon, { x: finalX, y: finalY }]);
    } else if (activeTab === 'devices' && selectedDevice) {
      const newDevice = {
        id: Date.now().toString(),
        entityId: selectedDevice,
        floorId: activeFloorId,
        x: finalX,
        y: finalY
      };
      const updated = [...deviceCoords, newDevice];
      setDeviceCoords(updated);
      localStorage.setItem('maya_floorplan_devices', JSON.stringify(updated));
      setSelectedDevice(null);
      window.dispatchEvent(new Event('maya_floorplan_updated'));
    }
  };

  const finishPolygon = () => {
    if (currentPolygon.length < 3) {
      alert("Une pièce doit comporter au moins 3 points !");
      return;
    }
    
    const updatedCoords = { 
      ...roomCoords, 
      [selectedRoom]: { floorId: activeFloorId, points: currentPolygon } 
    };
    setRoomCoords(updatedCoords);
    localStorage.setItem('maya_floorplan_coords', JSON.stringify(updatedCoords));
    
    setSelectedRoom(null);
    setCurrentPolygon([]);
    window.dispatchEvent(new Event('maya_floorplan_updated'));
  };

  const undoLastPoint = () => setCurrentPolygon(currentPolygon.slice(0, -1));

  const removeCoord = (room, e) => {
    e.stopPropagation();
    const updated = { ...roomCoords };
    delete updated[room];
    setRoomCoords(updated);
    localStorage.setItem('maya_floorplan_coords', JSON.stringify(updated));
    if (selectedRoom === room) {
      setSelectedRoom(null);
      setCurrentPolygon([]);
    }
    window.dispatchEvent(new Event('maya_floorplan_updated'));
  };

  const removeDevice = (dev, e) => {
    e.stopPropagation();
    const updated = deviceCoords.filter(d => d.id !== dev.id);
    setDeviceCoords(updated);
    localStorage.setItem('maya_floorplan_devices', JSON.stringify(updated));
    setSelectedDevice(dev.entityId);
    setActiveTab('devices');
    window.dispatchEvent(new Event('maya_floorplan_updated'));
  };

  const startDrawing = (room) => {
    setSelectedRoom(room);
    setCurrentPolygon([]);
  };

  const renderSVGPolygon = (points, fill, stroke) => {
    if (!points || !Array.isArray(points) || points.length === 0) return null;
    const pointsStr = points.map(p => `${p.x},${p.y}`).join(' ');
    return <polygon points={pointsStr} fill={fill} stroke={stroke} strokeWidth="0.5" />;
  };

  const getRoomPoints = (roomData) => {
    if (Array.isArray(roomData)) return { floorId: 'default', points: roomData };
    if (roomData && roomData.floorId) return roomData;
    if (roomData && typeof roomData.x !== 'undefined') return { floorId: 'default', points: [roomData] };
    return { floorId: 'default', points: [] };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      
      {/* Floor Manager Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', paddingBottom: '1rem', borderBottom: '1px solid var(--glass-border)' }}>
        <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Niveaux :</h3>
        <div style={{ display: 'flex', gap: '0.5rem', flex: 1, overflowX: 'auto' }}>
          {floors.map(floor => (
            <div key={floor.id} style={{ display: 'flex', alignItems: 'center', background: activeFloorId === floor.id ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.05)', borderRadius: '100px', padding: '0.25rem 0.5rem 0.25rem 1rem' }}>
              <button onClick={() => setActiveFloorId(floor.id)} style={{ background: 'transparent', border: 'none', color: activeFloorId === floor.id ? '#000' : 'var(--text-secondary)', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {floor.name}
              </button>
              {activeFloorId === floor.id && (
                <button onClick={() => handleRemoveFloor(floor.id)} style={{ background: 'rgba(0,0,0,0.1)', border: 'none', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '0.5rem', color: '#000', cursor: 'pointer' }}>
                  <XIcon size={12} />
                </button>
              )}
            </div>
          ))}
          <button onClick={handleAddFloor} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'transparent', border: '1px dashed var(--accent-cyan)', color: 'var(--accent-cyan)', borderRadius: '100px', padding: '0.5rem 1rem', cursor: 'pointer', fontWeight: 600 }}>
            <Plus size={16} /> Ajouter
          </button>
        </div>
      </div>

      {!image && (
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '2rem', borderRadius: '12px', border: '1px dashed var(--glass-border)', textAlign: 'center' }}>
          <input type="file" accept="image/*" onChange={handleImageUpload} id={`floorplan-upload-${activeFloorId}`} style={{ display: 'none' }} />
          <label htmlFor={`floorplan-upload-${activeFloorId}`} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
            <Upload size={48} color="var(--accent-cyan)" />
            <div>
              <h3 style={{ margin: 0, color: 'var(--text-primary)' }}>Uploader le plan pour "{floors.find(f => f.id === activeFloorId)?.name}"</h3>
            </div>
          </label>
        </div>
      )}

      {image && (
        <div className="plan-settings-layout">
          
          {/* Controls Sidebar */}
          <div className="plan-settings-sidebar">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <input type="file" accept="image/*" onChange={handleImageUpload} id={`floorplan-change-${activeFloorId}`} style={{ display: 'none' }} />
              <label htmlFor={`floorplan-change-${activeFloorId}`} style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', cursor: 'pointer', textDecoration: 'underline' }}>Changer d'image pour cet étage</label>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', padding: '0.25rem' }}>
              <button 
                onClick={() => { setActiveTab('rooms'); setSelectedDevice(null); }}
                style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: activeTab === 'rooms' ? 'var(--accent-cyan)' : 'transparent', color: activeTab === 'rooms' ? '#000' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}
              >
                <MousePointerSquareDashed size={16} /> Pièces
              </button>
              <button 
                onClick={() => { setActiveTab('devices'); setSelectedRoom(null); setCurrentPolygon([]); }}
                style={{ flex: 1, padding: '0.5rem', borderRadius: '6px', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', background: activeTab === 'devices' ? 'var(--accent-cyan)' : 'transparent', color: activeTab === 'devices' ? '#000' : 'var(--text-secondary)', cursor: 'pointer', fontWeight: 600 }}
              >
                <Lightbulb size={16} /> Appareils
              </button>
            </div>

            {/* ROOMS CONTENT */}
            {activeTab === 'rooms' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Sélectionnez une pièce puis dessinez son contour point par point.</p>
                {selectedRoom && (
                  <div style={{ padding: '1rem', background: 'rgba(6, 182, 212, 0.1)', borderRadius: '8px', border: '1px solid var(--accent-cyan)' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--accent-cyan)' }}>Dessin : {selectedRoom}</h4>
                    <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Points : {currentPolygon.length}</p>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={undoLastPoint} disabled={currentPolygon.length === 0} style={{ flex: 1, padding: '0.5rem', background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', color: 'white', cursor: currentPolygon.length > 0 ? 'pointer' : 'not-allowed' }}><CornerUpLeft size={18} style={{ margin: '0 auto' }} /></button>
                      <button onClick={finishPolygon} disabled={currentPolygon.length < 3} style={{ flex: 2, padding: '0.5rem', background: 'var(--accent-green)', border: 'none', borderRadius: '4px', color: 'white', fontWeight: 600, cursor: currentPolygon.length >= 3 ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem' }}><Check size={18} /> OK</button>
                    </div>
                    <button onClick={() => setSelectedRoom(null)} style={{ width: '100%', marginTop: '0.5rem', padding: '0.5rem', background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: '4px', color: 'var(--text-secondary)', cursor: 'pointer' }}>Annuler</button>
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto', maxHeight: '400px' }}>
                  {availableRooms.map(room => {
                    const roomData = getRoomPoints(roomCoords[room]);
                    const isPlaced = roomData.points.length > 0;
                    const isPlacedOnThisFloor = isPlaced && roomData.floorId === activeFloorId;
                    if (selectedRoom === room) return null;
                    return (
                      <div key={room} onClick={() => startDrawing(room)} style={{ padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', opacity: isPlaced && !isPlacedOnThisFloor ? 0.5 : 1 }}>
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ color: isPlacedOnThisFloor ? 'var(--text-primary)' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {isPlacedOnThisFloor && <Check size={14} color="var(--accent-green)" />}
                            {room}
                          </span>
                          {isPlaced && !isPlacedOnThisFloor && <span style={{ fontSize: '0.7rem', color: 'var(--accent-teal)' }}>Sur un autre niveau</span>}
                        </div>
                        {isPlacedOnThisFloor && (
                          <button onClick={(e) => removeCoord(room, e)} style={{ background: 'none', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', padding: 0 }}><Trash2 size={16} /></button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* DEVICES CONTENT */}
            {activeTab === 'devices' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Sélectionnez un appareil de votre tableau de bord puis cliquez sur le plan pour le placer.</p>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <select 
                    value={deviceRoomFilter}
                    onChange={(e) => setDeviceRoomFilter(e.target.value)}
                    style={{ flex: 1, background: 'rgba(15, 23, 42, 0.9)', border: '1px solid var(--glass-border)', color: '#f8fafc', padding: '0.5rem', borderRadius: '6px', outline: 'none' }}
                  >
                    <option value="all">Toutes les pièces</option>
                    {availableRooms.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>

                {selectedDevice && (
                  <div style={{ padding: '1rem', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px', border: '1px solid var(--accent-gold)' }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--accent-gold)' }}>Placer :</h4>
                    <p style={{ margin: '0 0 1rem 0', color: 'var(--text-primary)' }}>
                      {customNames[selectedDevice] || entities[selectedDevice]?.attributes?.friendly_name || selectedDevice}
                    </p>
                    <button onClick={() => setSelectedDevice(null)} style={{ width: '100%', padding: '0.5rem', background: 'transparent', border: '1px solid var(--glass-border)', borderRadius: '4px', color: 'var(--text-secondary)', cursor: 'pointer' }}>Annuler</button>
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', overflowY: 'auto', maxHeight: '400px' }}>
                  {pinnedEntitiesArray.filter(id => deviceRoomFilter === 'all' || pinnedEntities[id] === deviceRoomFilter).map(entityId => {
                    if (selectedDevice === entityId) return null;
                    
                    const entity = entities[entityId] || {};
                    const iconId = customIcons[entityId] || 'default';
                    let IconComp = ICON_COMPONENTS[iconId] || Power;
                    
                    if (iconId === 'default') {
                      const domain = entityId.split('.')[0];
                      if (domain === 'light') IconComp = Lightbulb;
                      if (domain === 'switch') IconComp = Plug;
                      if (domain === 'cover') IconComp = AppWindow;
                      if (domain === 'media_player') IconComp = Tv;
                      if (domain === 'climate') IconComp = Thermometer;
                    }

                    return (
                      <div key={entityId} onClick={() => setSelectedDevice(entityId)} style={{ padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', borderRadius: '8px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                          <IconComp size={16} color="var(--accent-gold)" style={{ flexShrink: 0 }} />
                          <span style={{ color: 'var(--text-primary)', fontSize: '0.9rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {customNames[entityId] || entity.attributes?.friendly_name || entityId}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {pinnedEntitiesArray.length === 0 && <div style={{ color: 'var(--text-secondary)' }}>Aucun appareil épinglé.</div>}
                </div>
              </div>
            )}

          </div>

          {/* Interactive Map */}
          <div className="plan-settings-map">
            <img 
              ref={imageRef}
              src={image} 
              onClick={handleImageClick}
              style={{ maxWidth: '100%', maxHeight: '100%', display: 'block', cursor: (selectedRoom || selectedDevice) ? 'crosshair' : 'default' }} 
            />
            
            {imgSize.width > 0 && (
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: imgSize.width, height: imgSize.height, pointerEvents: 'none' }}>
                <svg style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }} viewBox="0 0 100 100" preserveAspectRatio="none">
                  {Object.entries(roomCoords).map(([room, data]) => {
                    const roomData = getRoomPoints(data);
                    if (roomData.floorId !== activeFloorId) return null;
                    if (roomData.points.length === 1) return <circle key={room} cx={roomData.points[0].x} cy={roomData.points[0].y} r="1" fill="rgba(6, 182, 212, 0.5)" stroke="var(--accent-cyan)" strokeWidth="0.5" />;
                    return <g key={room}>{renderSVGPolygon(roomData.points, 'rgba(6, 182, 212, 0.3)', 'var(--accent-cyan)')}</g>;
                  })}
                  {selectedRoom && currentPolygon.length > 0 && (
                    <g>
                      <polyline points={currentPolygon.map(p => `${p.x},${p.y}`).join(' ')} fill="rgba(255, 255, 255, 0.1)" stroke="var(--accent-green)" strokeWidth="0.5" strokeDasharray="1" />
                      {currentPolygon.map((p, idx) => <circle key={idx} cx={p.x} cy={p.y} r="0.5" fill="var(--accent-green)" />)}
                    </g>
                  )}
                </svg>

                {/* Render placed devices */}
                {deviceCoords.filter(d => d.floorId === activeFloorId).map(dev => (
                  <div key={dev.id} 
                    onClick={(e) => removeDevice(dev, e)}
                    style={{
                      position: 'absolute', left: `${dev.x}%`, top: `${dev.y}%`, transform: 'translate(-50%, -50%)',
                      zIndex: 20,
                      background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', padding: '0.25rem', borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.5)', pointerEvents: 'all',
                      cursor: 'pointer'
                    }}
                    title="Cliquez pour déplacer"
                  >
                    <div style={{ width: 14, height: 14, background: 'var(--accent-gold)', borderRadius: '50%' }}></div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}
    </div>
  );
};

const XIcon = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
);

export default PlanSettings;
