import React, { useState, useEffect } from 'react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { Power, Pin, Search, Plus, Edit2, Check, Lightbulb, Plug, Tv, Fan, Thermometer, Lock, DoorClosed, AppWindow, Speaker, Monitor, Router, ShieldAlert, Activity, Droplets, Flame, Blinds, Bed, Sofa, Car, Wind } from 'lucide-react';

const DEFAULT_ROOMS = ["Général", "Salon", "Cuisine", "Chambre", "Bureau", "Salle de bain", "Extérieur", "Garage"];

const ICON_OPTIONS = {
  'default': 'Auto',
  'lightbulb': 'Ampoule',
  'plug': 'Prise',
  'tv': 'Télévision',
  'fan': 'Ventilateur',
  'hood': 'Hotte',
  'thermometer': 'Thermostat',
  'lock': 'Serrure',
  'door': 'Porte',
  'window': 'Fenêtre',
  'speaker': 'Enceinte',
  'monitor': 'Ordinateur / PC',
  'router': 'Routeur / WiFi',
  'shield': 'Alarme',
  'activity': 'Mouvement',
  'droplets': 'Capteur Eau',
  'flame': 'Chauffage / Gaz',
  'blinds': 'Volet / Store',
  'bed': 'Lit',
  'sofa': 'Canapé',
  'car': 'Voiture / Garage',
  'coffee': 'Cafetière'
};

const HAEntitySelector = () => {
  const { entities, connected } = useHomeAssistant();
  const [searchTerm, setSearchTerm] = useState('');
  const [pinnedEntities, setPinnedEntities] = useState({}); // { entity_id: 'room_name' }
  const [customRooms, setCustomRooms] = useState([]);
  const [newRoomName, setNewRoomName] = useState('');
  const [customNames, setCustomNames] = useState({});
  const [customIcons, setCustomIcons] = useState({});
  const [editingEntityId, setEditingEntityId] = useState(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    // Charger les entités épinglées
    const savedEntities = localStorage.getItem('maya_dashboard_entities');
    if (savedEntities) {
      try {
        const parsed = JSON.parse(savedEntities);
        if (Array.isArray(parsed)) {
          const migrated = {};
          parsed.forEach(id => { migrated[id] = 'Général'; });
          setPinnedEntities(migrated);
        } else {
          setPinnedEntities(parsed);
        }
      } catch (e) {
        console.error("Error loading pinned entities", e);
      }
    }

    // Charger les pièces personnalisées
    const savedRooms = localStorage.getItem('maya_custom_rooms');
    if (savedRooms) {
      try {
        setCustomRooms(JSON.parse(savedRooms));
      } catch (e) {
        console.error("Error loading custom rooms", e);
      }
    }

    // Charger les noms personnalisés
    const savedNames = localStorage.getItem('maya_custom_names');
    if (savedNames) {
      try {
        setCustomNames(JSON.parse(savedNames));
      } catch (e) {
        console.error("Error loading custom names", e);
      }
    }

    // Charger les icônes personnalisées
    const savedIcons = localStorage.getItem('maya_custom_icons');
    if (savedIcons) {
      try {
        setCustomIcons(JSON.parse(savedIcons));
      } catch (e) {
        console.error("Error loading custom icons", e);
      }
    }
  }, []);

  const allRooms = [...new Set([...DEFAULT_ROOMS, ...customRooms])];

  const addCustomRoom = () => {
    const trimmed = newRoomName.trim();
    if (trimmed && !allRooms.includes(trimmed)) {
      const updatedRooms = [...customRooms, trimmed];
      setCustomRooms(updatedRooms);
      localStorage.setItem('maya_custom_rooms', JSON.stringify(updatedRooms));
      setNewRoomName('');
    }
  };

  const togglePin = (entityId, roomName) => {
    const updated = { ...pinnedEntities };
    if (updated[entityId]) {
      delete updated[entityId]; // Retirer si déjà épinglé
    } else {
      updated[entityId] = roomName; // Ajouter avec la pièce choisie
    }
    setPinnedEntities(updated);
    localStorage.setItem('maya_dashboard_entities', JSON.stringify(updated));
    window.dispatchEvent(new Event('maya_dashboard_updated'));
  };

  const updateRoom = (entityId, roomName) => {
    const updated = { ...pinnedEntities, [entityId]: roomName };
    setPinnedEntities(updated);
    localStorage.setItem('maya_dashboard_entities', JSON.stringify(updated));
    window.dispatchEvent(new Event('maya_dashboard_updated'));
  };

  const saveCustomName = (entityId) => {
    const updated = { ...customNames };
    if (editingName.trim()) {
      updated[entityId] = editingName.trim();
    } else {
      delete updated[entityId]; // Si vide, on retire le nom personnalisé
    }
    setCustomNames(updated);
    localStorage.setItem('maya_custom_names', JSON.stringify(updated));
    setEditingEntityId(null);
    window.dispatchEvent(new Event('maya_dashboard_updated'));
  };

  const updateIcon = (entityId, iconId) => {
    const updated = { ...customIcons };
    if (iconId === 'default') {
      delete updated[entityId];
    } else {
      updated[entityId] = iconId;
    }
    setCustomIcons(updated);
    localStorage.setItem('maya_custom_icons', JSON.stringify(updated));
    window.dispatchEvent(new Event('maya_dashboard_updated'));
  };

  if (!connected) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Connectez Home Assistant pour voir vos entités.
      </div>
    );
  }

  const allEntities = Object.values(entities || {}).filter(ent => {
    const domain = ent.entity_id.split('.')[0];
    const allowedDomains = ['light', 'switch', 'climate', 'sensor', 'binary_sensor', 'cover', 'lock', 'alarm_control_panel', 'media_player'];
    if (!allowedDomains.includes(domain)) return false;
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      return ent.entity_id.toLowerCase().includes(search) || (ent.attributes?.friendly_name || '').toLowerCase().includes(search);
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      
      {/* Gestion des Pièces */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        background: 'rgba(255,255,255,0.05)',
        border: '1px solid var(--glass-border)',
        padding: '0.75rem 1rem',
        borderRadius: '12px',
        gap: '1rem'
      }}>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '0.9rem', marginRight: '1rem' }}>Gérer les Pièces</span>
          <input 
            type="text" 
            placeholder="Nouvelle pièce..." 
            value={newRoomName}
            onChange={e => setNewRoomName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addCustomRoom()}
            style={{ 
              background: 'rgba(0,0,0,0.2)', 
              border: '1px solid var(--glass-border)', 
              color: 'white', 
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              outline: 'none',
              flex: 1,
              maxWidth: '200px'
            }}
          />
          <button 
            onClick={addCustomRoom}
            style={{
              background: 'var(--accent-cyan)',
              color: '#000',
              border: 'none',
              borderRadius: '6px',
              padding: '0.5rem',
              marginLeft: '0.5rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Plus size={18} />
          </button>
        </div>
      </div>

      {/* Barre de recherche */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        background: 'rgba(255,255,255,0.05)', 
        border: '1px solid var(--glass-border)', 
        padding: '0.75rem 1rem', 
        borderRadius: '12px',
        marginBottom: '1rem'
      }}>
        <Search size={20} color="var(--text-secondary)" style={{ marginRight: '1rem' }} />
        <input 
          type="text" 
          placeholder="Rechercher une entité (ex: salon)..." 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          style={{ background: 'transparent', border: 'none', color: 'white', width: '100%', outline: 'none' }}
        />
      </div>

      {/* Liste des Entités */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '1rem' }}>
        {allEntities.map(entity => {
          const isPinned = !!pinnedEntities[entity.entity_id];
          const currentRoom = pinnedEntities[entity.entity_id] || 'Général';
          const domain = entity.entity_id.split('.')[0];
          
          const translateState = (state) => {
            if (state === 'on') return 'Allumé';
            if (state === 'off') return 'Éteint';
            if (state === 'open') return 'Ouvert';
            if (state === 'closed') return 'Fermé';
            if (state === 'playing') return 'Lecture';
            if (state === 'paused') return 'Pause';
            if (state === 'unavailable') return 'Indisponible';
            return state;
          };
          
          const stateVal = entity.state || 'unknown';
          const isOn = stateVal === 'on' || stateVal === 'open' || stateVal === 'playing';
          
          return (
            <div key={entity.entity_id} style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '1rem',
              background: isPinned ? 'rgba(6, 182, 212, 0.1)' : 'rgba(255,255,255,0.02)',
              border: isPinned ? '1px solid var(--accent-cyan)' : '1px solid var(--glass-border)',
              borderRadius: '12px',
              gap: '1rem',
              transition: 'all 0.2s'
            }}>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  {editingEntityId === entity.entity_id ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                      <input 
                        type="text" 
                        value={editingName} 
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && saveCustomName(entity.entity_id)}
                        autoFocus
                        style={{ 
                          background: 'rgba(0,0,0,0.5)', border: '1px solid var(--accent-cyan)', 
                          color: 'white', padding: '0.25rem 0.5rem', borderRadius: '4px', width: '100%', outline: 'none' 
                        }}
                      />
                      <button onClick={() => saveCustomName(entity.entity_id)} style={{ background: 'none', border: 'none', color: 'var(--accent-green)', cursor: 'pointer' }}>
                        <Check size={18} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {customNames[entity.entity_id] || entity.attributes?.friendly_name || entity.entity_id}
                      </h4>
                      <button 
                        onClick={() => {
                          setEditingEntityId(entity.entity_id);
                          setEditingName(customNames[entity.entity_id] || entity.attributes?.friendly_name || entity.entity_id);
                        }} 
                        style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                        title="Renommer"
                      >
                        <Edit2 size={14} />
                      </button>
                    </>
                  )}
                </div>
                <p style={{ margin: '0', color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                  {entity.entity_id}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                  <span style={{ 
                    fontSize: '0.7rem', 
                    padding: '0.15rem 0.5rem', 
                    background: 'rgba(255,255,255,0.1)', 
                    borderRadius: '100px',
                    color: 'var(--text-secondary)',
                    textTransform: 'uppercase'
                  }}>
                    {domain}
                  </span>
                  
                  <span style={{ 
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.7rem', 
                    padding: '0.15rem 0.5rem', 
                    background: isOn ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.05)', 
                    borderRadius: '100px',
                    color: isOn ? 'var(--accent-green)' : 'var(--text-secondary)',
                    textTransform: 'uppercase'
                  }}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: isOn ? 'var(--accent-green)' : 'var(--text-secondary)' }}></div>
                    {translateState(stateVal)}
                  </span>
                </div>
              </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'flex-start', marginTop: 'auto' }}>
                <select 
                  value={customIcons[entity.entity_id] || 'default'}
                  onChange={(e) => updateIcon(entity.entity_id, e.target.value)}
                  style={{
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid var(--glass-border)',
                    color: '#f8fafc',
                    borderRadius: '6px',
                    padding: '0.35rem 0.5rem',
                    fontSize: '0.85rem',
                    outline: 'none',
                    cursor: 'pointer',
                    flex: 1
                  }}
                >
                  {Object.entries(ICON_OPTIONS).map(([val, label]) => (
                    <option key={val} value={val} style={{ background: '#0f172a', color: '#f8fafc' }}>
                      {label}
                    </option>
                  ))}
                </select>

                <select 
                  value={currentRoom} 
                  onChange={(e) => updateRoom(entity.entity_id, e.target.value)}
                  style={{ 
                    background: 'rgba(15, 23, 42, 0.9)', 
                    border: '1px solid var(--glass-border)', 
                    color: '#f8fafc', 
                    borderRadius: '6px', 
                    padding: '0.35rem 0.5rem', 
                    fontSize: '0.85rem',
                    outline: 'none',
                    cursor: 'pointer',
                    flex: 1
                  }}
                >
                  {allRooms.map(r => (
                    <option key={r} value={r} style={{ background: '#0f172a', color: '#f8fafc' }}>{r}</option>
                  ))}
                </select>

                <button 
                  onClick={() => togglePin(entity.entity_id, currentRoom)}
                  style={{
                    background: isPinned ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.05)',
                    border: '1px solid',
                    borderColor: isPinned ? 'var(--accent-cyan)' : 'var(--glass-border)',
                    borderRadius: '50%',
                    width: '36px',
                    height: '36px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isPinned ? '#000' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    transition: 'all 0.3s'
                  }}
                  title={isPinned ? "Désépingler de l'accueil" : "Épingler sur l'accueil"}
                >
                  <Pin size={16} fill={isPinned ? '#000' : 'none'} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default HAEntitySelector;
