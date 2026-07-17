import React, { useState, useEffect } from 'react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { CloudRain, Check, Clock, Users, Music, ChevronUp, ChevronDown } from 'lucide-react';

const WeatherSettings = () => {
  const { entities, connected } = useHomeAssistant();
  const [selectedWeather, setSelectedWeather] = useState('');
  const [selectedSpotify, setSelectedSpotify] = useState('');
  const [clockEnabled, setClockEnabled] = useState(true);
  const [profilesEnabled, setProfilesEnabled] = useState(true);
  const [eventsEnabled, setEventsEnabled] = useState(true);
  const [weatherEnabled, setWeatherEnabled] = useState(true);
  const [spotifyEnabled, setSpotifyEnabled] = useState(true);
  const [widgetOrder, setWidgetOrder] = useState(['weather', 'spotify', 'profiles', 'events']);

  useEffect(() => {
    const savedWeather = localStorage.getItem('maya_weather_entity');
    if (savedWeather) setSelectedWeather(savedWeather);
    
    const savedClock = localStorage.getItem('maya_widget_clock');
    if (savedClock !== null) setClockEnabled(savedClock === 'true');

    const savedProfiles = localStorage.getItem('maya_widget_profiles');
    if (savedProfiles !== null) setProfilesEnabled(savedProfiles === 'true');

    const savedEvents = localStorage.getItem('maya_widget_events');
    if (savedEvents !== null) setEventsEnabled(savedEvents === 'true');

    const savedSpotify = localStorage.getItem('maya_spotify_entity');
    if (savedSpotify) setSelectedSpotify(savedSpotify);

    const savedWeatherWidget = localStorage.getItem('maya_widget_weather_enabled');
    if (savedWeatherWidget !== null) setWeatherEnabled(savedWeatherWidget === 'true');

    const savedSpotifyWidget = localStorage.getItem('maya_widget_spotify_enabled');
    if (savedSpotifyWidget !== null) setSpotifyEnabled(savedSpotifyWidget === 'true');

    const savedOrder = localStorage.getItem('maya_widget_order');
    if (savedOrder) {
      try {
        const parsed = JSON.parse(savedOrder);
        if (!parsed.includes('events')) parsed.push('events');
        setWidgetOrder(parsed.filter(id => id !== 'clock'));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleSelectWeather = (entityId) => {
    setSelectedWeather(entityId);
    localStorage.setItem('maya_weather_entity', entityId);
    window.dispatchEvent(new Event('maya_weather_updated'));
  };

  const handleSelectSpotify = (entityId) => {
    setSelectedSpotify(entityId);
    localStorage.setItem('maya_spotify_entity', entityId);
    window.dispatchEvent(new Event('maya_spotify_updated'));
  };

  const toggleWeather = () => {
    const newVal = !weatherEnabled;
    setWeatherEnabled(newVal);
    localStorage.setItem('maya_widget_weather_enabled', newVal.toString());
    window.dispatchEvent(new Event('maya_widgets_updated'));
  };

  const toggleSpotify = () => {
    const newVal = !spotifyEnabled;
    setSpotifyEnabled(newVal);
    localStorage.setItem('maya_widget_spotify_enabled', newVal.toString());
    window.dispatchEvent(new Event('maya_widgets_updated'));
  };

  const toggleClock = () => {
    const newVal = !clockEnabled;
    setClockEnabled(newVal);
    localStorage.setItem('maya_widget_clock', newVal.toString());
    window.dispatchEvent(new Event('maya_widgets_updated'));
  };

  const toggleProfiles = () => {
    const newVal = !profilesEnabled;
    setProfilesEnabled(newVal);
    localStorage.setItem('maya_widget_profiles', newVal.toString());
    window.dispatchEvent(new Event('maya_widgets_updated'));
  };

  const toggleEvents = () => {
    const newVal = !eventsEnabled;
    setEventsEnabled(newVal);
    localStorage.setItem('maya_widget_events', newVal.toString());
    window.dispatchEvent(new Event('maya_widgets_updated'));
  };

  const moveUp = (id) => {
    const idx = widgetOrder.indexOf(id);
    if (idx > 0) {
      const newOrder = [...widgetOrder];
      [newOrder[idx - 1], newOrder[idx]] = [newOrder[idx], newOrder[idx - 1]];
      setWidgetOrder(newOrder);
      localStorage.setItem('maya_widget_order', JSON.stringify(newOrder));
      window.dispatchEvent(new Event('maya_widgets_updated'));
    }
  };

  const moveDown = (id) => {
    const idx = widgetOrder.indexOf(id);
    if (idx < widgetOrder.length - 1) {
      const newOrder = [...widgetOrder];
      [newOrder[idx + 1], newOrder[idx]] = [newOrder[idx], newOrder[idx + 1]];
      setWidgetOrder(newOrder);
      localStorage.setItem('maya_widget_order', JSON.stringify(newOrder));
      window.dispatchEvent(new Event('maya_widgets_updated'));
    }
  };

  if (!connected) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-secondary)' }}>
        Connectez Home Assistant pour configurer les widgets.
      </div>
    );
  }

  const weatherEntities = Object.values(entities || {}).filter(ent => ent.entity_id.startsWith('weather.'));
  const mediaEntities = Object.values(entities || {}).filter(ent => ent.entity_id.startsWith('media_player.'));

  const OrderButtons = ({ id, index }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginLeft: 'auto' }}>
      <button 
        onClick={() => moveUp(id)} 
        disabled={index === 0}
        style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', cursor: index === 0 ? 'default' : 'pointer', padding: '4px', opacity: index === 0 ? 0.3 : 1 }}
      >
        <ChevronUp size={16} color="var(--text-primary)" />
      </button>
      <button 
        onClick={() => moveDown(id)} 
        disabled={index === widgetOrder.length - 1}
        style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '4px', cursor: index === widgetOrder.length - 1 ? 'default' : 'pointer', padding: '4px', opacity: index === widgetOrder.length - 1 ? 0.3 : 1 }}
      >
        <ChevronDown size={16} color="var(--text-primary)" />
      </button>
    </div>
  );

  const renderWeather = (index) => (
    <div key="weather" style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
        <CloudRain size={20} color="var(--accent-cyan)" style={{ marginRight: '1rem' }} />
        <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.1rem' }}>Widget Météo</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginLeft: 'auto' }}>
          <div 
            onClick={toggleWeather}
            style={{ width: '48px', height: '24px', background: weatherEnabled ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)', borderRadius: '12px', position: 'relative', cursor: 'pointer', transition: 'all 0.2s' }}
          >
            <div style={{ position: 'absolute', top: '2px', left: weatherEnabled ? '26px' : '2px', width: '20px', height: '20px', background: weatherEnabled ? '#000' : 'var(--text-secondary)', borderRadius: '50%', transition: 'all 0.2s' }} />
          </div>
          <OrderButtons id="weather" index={index} />
        </div>
      </div>

      {weatherEntities.length === 0 ? (
        <div style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'center', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
          Aucune entité météo trouvée dans Home Assistant.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
          {weatherEntities.map(entity => {
            const isSelected = selectedWeather === entity.entity_id;
            return (
              <div 
                key={entity.entity_id} 
                onClick={() => handleSelectWeather(entity.entity_id)}
                style={{
                  display: 'flex', alignItems: 'center', padding: '1rem',
                  background: isSelected ? 'rgba(6, 182, 212, 0.1)' : 'rgba(255,255,255,0.02)',
                  border: isSelected ? '1px solid var(--accent-cyan)' : '1px solid var(--glass-border)',
                  borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s', position: 'relative'
                }}
              >
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {entity.attributes?.friendly_name || entity.entity_id}
                  </h4>
                  <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                    {entity.entity_id}
                  </p>
                </div>
                {isSelected && (
                  <div style={{ background: 'var(--accent-cyan)', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '1rem' }}>
                    <Check size={14} color="#000" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderSpotify = (index) => (
    <div key="spotify" style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1rem' }}>
        <Music size={20} color="var(--accent-cyan)" style={{ marginRight: '1rem' }} />
        <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.1rem' }}>Widget Spotify / Multimédia</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginLeft: 'auto' }}>
          <div 
            onClick={toggleSpotify}
            style={{ width: '48px', height: '24px', background: spotifyEnabled ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)', borderRadius: '12px', position: 'relative', cursor: 'pointer', transition: 'all 0.2s' }}
          >
            <div style={{ position: 'absolute', top: '2px', left: spotifyEnabled ? '26px' : '2px', width: '20px', height: '20px', background: spotifyEnabled ? '#000' : 'var(--text-secondary)', borderRadius: '50%', transition: 'all 0.2s' }} />
          </div>
          <OrderButtons id="spotify" index={index} />
        </div>
      </div>

      {mediaEntities.length === 0 ? (
        <div style={{ padding: '1rem', color: 'var(--text-secondary)', textAlign: 'center', background: 'rgba(0,0,0,0.2)', borderRadius: '12px' }}>
          Aucun lecteur multimédia trouvé dans Home Assistant.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem' }}>
          {mediaEntities.map(entity => {
            const isSelected = selectedSpotify === entity.entity_id;
            return (
              <div 
                key={entity.entity_id} 
                onClick={() => handleSelectSpotify(entity.entity_id)}
                style={{
                  display: 'flex', alignItems: 'center', padding: '1rem',
                  background: isSelected ? 'rgba(6, 182, 212, 0.1)' : 'rgba(255,255,255,0.02)',
                  border: isSelected ? '1px solid var(--accent-cyan)' : '1px solid var(--glass-border)',
                  borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s', position: 'relative'
                }}
              >
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {entity.attributes?.friendly_name || entity.entity_id}
                  </h4>
                  <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.8rem', fontFamily: 'monospace' }}>
                    {entity.entity_id}
                  </p>
                </div>
                {isSelected && (
                  <div style={{ background: 'var(--accent-cyan)', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '1rem' }}>
                    <Check size={14} color="#000" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderClock = () => (
    <div key="clock" style={{ display: 'flex', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
        <Clock size={20} color="var(--accent-cyan)" style={{ marginRight: '1rem' }} />
        <div>
          <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.1rem' }}>Widget Heure</h3>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Affiche l'heure en haut à gauche du plan.</p>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <div 
          onClick={toggleClock}
          style={{ width: '48px', height: '24px', background: clockEnabled ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)', borderRadius: '12px', position: 'relative', cursor: 'pointer', transition: 'all 0.2s' }}
        >
          <div style={{ position: 'absolute', top: '2px', left: clockEnabled ? '26px' : '2px', width: '20px', height: '20px', background: clockEnabled ? '#000' : 'var(--text-secondary)', borderRadius: '50%', transition: 'all 0.2s' }} />
        </div>
      </div>
    </div>
  );

  const renderProfiles = (index) => (
    <div key="profiles" style={{ display: 'flex', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
        <Users size={20} color="var(--accent-cyan)" style={{ marginRight: '1rem' }} />
        <div>
          <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.1rem' }}>Widget Profils</h3>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Affiche la présence de la famille sur le plan.</p>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <div 
          onClick={toggleProfiles}
          style={{ width: '48px', height: '24px', background: profilesEnabled ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)', borderRadius: '12px', position: 'relative', cursor: 'pointer', transition: 'all 0.2s' }}
        >
          <div style={{ position: 'absolute', top: '2px', left: profilesEnabled ? '26px' : '2px', width: '20px', height: '20px', background: profilesEnabled ? '#000' : 'var(--text-secondary)', borderRadius: '50%', transition: 'all 0.2s' }} />
        </div>
        <OrderButtons id="profiles" index={index} />
      </div>
    </div>
  );

  const renderEvents = (index) => (
    <div key="events" style={{ display: 'flex', alignItems: 'center', padding: '1rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--glass-border)', borderRadius: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', flex: 1 }}>
        <Clock size={20} color="var(--accent-cyan)" style={{ marginRight: '1rem' }} />
        <div>
          <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.1rem' }}>Widget Événements</h3>
          <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Affiche les rappels de poubelles et rendez-vous.</p>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <div 
          onClick={toggleEvents}
          style={{ width: '48px', height: '24px', background: eventsEnabled ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)', borderRadius: '12px', position: 'relative', cursor: 'pointer', transition: 'all 0.2s' }}
        >
          <div style={{ position: 'absolute', top: '2px', left: eventsEnabled ? '26px' : '2px', width: '20px', height: '20px', background: eventsEnabled ? '#000' : 'var(--text-secondary)', borderRadius: '50%', transition: 'all 0.2s' }} />
        </div>
        <OrderButtons id="events" index={index} />
      </div>
    </div>
  );

  const widgetRenderers = {
    weather: renderWeather,
    spotify: renderSpotify,
    profiles: renderProfiles,
    events: renderEvents
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {renderClock()}
      <div style={{ height: '1px', background: 'var(--glass-border)', margin: '0.5rem 0' }} />
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
        Les widgets peuvent être déplacés manuellement avec la souris directement sur le plan 3D !
      </p>
      {widgetOrder.map((id, index) => {
        if (widgetRenderers[id]) {
          return widgetRenderers[id](index);
        }
        return null;
      })}
    </div>
  );
};

export default WeatherSettings;
