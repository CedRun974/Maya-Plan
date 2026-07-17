import React, { useState, useEffect } from 'react';
import './App.css';
import { MapPin, Settings, ArrowLeft, Map, Clock, User, ShoppingCart, CalendarDays } from 'lucide-react';
import Header from './components/Header';
import Avatar from './components/Avatar';
import { useHomeAssistant } from './components/HomeAssistantProvider';

import SettingsView from './components/SettingsView';
import FloorplanView from './components/FloorplanView';
import ShoppingView from './components/ShoppingView';
import HistoryView from './components/HistoryView';
import EventsSettings from './components/EventsSettings';
import WeatherPanel from './components/WeatherPanel';
import ClockWidget from './components/ClockWidget';
import ProfilesWidget from './components/ProfilesWidget';
import SpotifyWidget from './components/SpotifyWidget';
import DraggableWidget from './components/DraggableWidget';
import EventsWidget from './components/EventsWidget';

function App() {
  const { entities, error } = useHomeAssistant();
  const [currentView, setCurrentView] = useState('floorplan');
  const [floors, setFloors] = useState([{ id: 'default', name: 'Rez-de-chaussée' }]);
  const [activeFloorId, setActiveFloorId] = useState('default');
  
  const [allProfiles, setAllProfiles] = useState([]);
  const [widgetOrder, setWidgetOrder] = useState(['weather', 'spotify', 'profiles', 'events']);
  const [clockEnabled, setClockEnabled] = useState(true);
  const [eventsEnabled, setEventsEnabled] = useState(true);
  const [weatherEnabled, setWeatherEnabled] = useState(true);
  const [spotifyEnabled, setSpotifyEnabled] = useState(true);
  
  const isFloorplan = currentView === 'floorplan';

  useEffect(() => {
    const loadWidgetSettings = () => {
      const savedOrder = localStorage.getItem('maya_widget_order');
      if (savedOrder) {
        try {
          let parsed = JSON.parse(savedOrder);
          if (!parsed.includes('events')) {
            parsed.push('events');
            localStorage.setItem('maya_widget_order', JSON.stringify(parsed));
          }
          setWidgetOrder(parsed);
        } catch (e) {}
      }
      const savedClock = localStorage.getItem('maya_widget_clock');
      if (savedClock !== null) setClockEnabled(savedClock === 'true');
      const savedEvents = localStorage.getItem('maya_widget_events');
      if (savedEvents !== null) setEventsEnabled(savedEvents === 'true');
      const savedWeather = localStorage.getItem('maya_widget_weather_enabled');
      if (savedWeather !== null) setWeatherEnabled(savedWeather === 'true');
      const savedSpotify = localStorage.getItem('maya_widget_spotify_enabled');
      if (savedSpotify !== null) setSpotifyEnabled(savedSpotify === 'true');
    };
    loadWidgetSettings();
    window.addEventListener('maya_widgets_updated', loadWidgetSettings);
    return () => window.removeEventListener('maya_widgets_updated', loadWidgetSettings);
  }, []);

  useEffect(() => {
    const loadFloors = () => {
      const savedFloors = localStorage.getItem('maya_floors');
      if (savedFloors) setFloors(JSON.parse(savedFloors));
    };
    loadFloors();
    window.addEventListener('maya_floorplan_updated', loadFloors);
    return () => window.removeEventListener('maya_floorplan_updated', loadFloors);
  }, []);

  useEffect(() => {
    const loadProfile = () => {
      const activeId = localStorage.getItem('maya_active_profile');
      const savedProfiles = localStorage.getItem('maya_profiles');
      if (savedProfiles) {
        let profiles = JSON.parse(savedProfiles);
        // Put the active profile first if it exists
        if (activeId) {
          const activeIndex = profiles.findIndex(p => p.id === activeId);
          if (activeIndex > 0) {
            const active = profiles.splice(activeIndex, 1)[0];
            profiles.unshift(active);
          }
        }
        setAllProfiles(profiles);
      }
    };
    loadProfile();
    window.addEventListener('maya_profile_updated', loadProfile);
    return () => window.removeEventListener('maya_profile_updated', loadProfile);
  }, []);

  const getBtnStyle = (isActive) => ({
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    border: 'none',
    background: isActive ? 'var(--accent-cyan)' : 'transparent',
    color: isActive ? '#000' : 'var(--text-secondary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all 0.3s',
    boxShadow: isActive ? '0 0 15px rgba(6, 182, 212, 0.4)' : 'none',
  });

  return (
    <div style={{ padding: isFloorplan ? '0' : '0.5rem', height: '100vh', width: '100vw', position: 'relative' }}>
      {error && (
        <div style={{
          position: 'absolute', top: '10px', left: '10px', right: '10px', zIndex: 9999,
          background: 'rgba(239, 68, 68, 0.9)', color: 'white', padding: '1rem',
          borderRadius: '8px', border: '1px solid #f87171', fontWeight: 'bold'
        }}>
          Erreur Maya : {error}
        </div>
      )}

      {isFloorplan && (
        <div className="dashboard-floorplan-wrapper">
          {/* Floorplan Area (Full screen) */}
          <div className="dashboard-floorplan-inner">
            <FloorplanView floors={floors} activeFloorId={activeFloorId} />
          </div>
          
          {/* Top Left Widgets (Clock & Events) */}
          <div className="dashboard-topleft-widgets">
            {clockEnabled && (
              <DraggableWidget id="clock" defaultPosition={{ x: 112, y: 24 }}>
                <ClockWidget />
              </DraggableWidget>
            )}
            {eventsEnabled && (
              <DraggableWidget id="events" defaultPosition={{ x: 112, y: 150 }}>
                <div style={{ width: '320px', pointerEvents: 'auto' }}>
                  <EventsWidget />
                </div>
              </DraggableWidget>
            )}
            </div>
            
            {/* Mobile Floor Selector */}
            {floors.length > 1 && (
              <div className="mobile-floor-selector">
                {floors.slice().reverse().map(floor => (
                  <button 
                    key={floor.id} 
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveFloorId(floor.id);
                    }}
                    className={activeFloorId === floor.id ? 'active' : ''}
                    title={floor.name}
                  >
                    {floor.name.charAt(0).toUpperCase()}
                  </button>
                ))}
              </div>
            )}
            
            {/* Widgets Grid / Floating Sidebar on the right */}
          <div className="dashboard-widgets-sidebar">
            {widgetOrder.includes('weather') && weatherEnabled && (
              <div style={{ width: '100%', pointerEvents: 'auto' }}>
                <WeatherPanel />
              </div>
            )}
            {widgetOrder.includes('spotify') && spotifyEnabled && (
              <div style={{ width: '100%', pointerEvents: 'auto' }}>
                <SpotifyWidget />
              </div>
            )}
            {widgetOrder.includes('profiles') && (
              <div style={{ width: '100%', pointerEvents: 'auto' }}>
                <ProfilesWidget />
              </div>
            )}

          </div>
        </div>
      )}

      <div className={isFloorplan ? "" : "glass-panel"} style={{ 
        width: '100%', 
        height: '100%', 
        padding: isFloorplan ? '1.5rem' : '1.5rem',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 1,
        pointerEvents: isFloorplan ? 'none' : 'auto',
        overflow: 'hidden'
      }}>
        {/* Glow effect specific to the dashboard */}
        {!isFloorplan && (
          <div style={{
            position: 'absolute',
            top: '-20%',
            left: '30%',
            width: '60%',
            height: '60%',
            background: 'radial-gradient(ellipse, rgba(20, 184, 166, 0.15), transparent 70%)',
            zIndex: 0,
            pointerEvents: 'none'
          }} />
        )}

        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ pointerEvents: 'auto' }}>
            <Header currentView={currentView} onNavigate={setCurrentView} />
          </div>
          
          {currentView === 'history' ? (
            <div style={{ flex: 1, marginTop: '2rem', height: 'calc(100% - 80px)', paddingLeft: '6rem', paddingBottom: '2rem', overflow: 'hidden', pointerEvents: 'auto' }}>
              <HistoryView />
            </div>
          ) : currentView === 'floorplan' ? (
            null // FloorplanView is rendered as a background above
          ) : currentView === 'shopping' ? (
            <div style={{ flex: 1, marginTop: '2rem', height: 'calc(100% - 80px)', paddingLeft: '6rem', paddingBottom: '2rem', overflow: 'hidden', pointerEvents: 'auto' }}>
              <ShoppingView />
            </div>
          ) : currentView === 'events' ? (
            <div style={{ flex: 1, marginTop: '2rem', height: 'calc(100% - 80px)', paddingLeft: '6rem', paddingBottom: '2rem', overflow: 'hidden', pointerEvents: 'auto', display: 'flex', justifyContent: 'center' }}>
              <div style={{ width: '100%', maxWidth: '800px', height: '100%', overflowY: 'auto', paddingRight: '1rem' }}>
                <EventsSettings />
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, marginTop: '2rem', height: 'calc(100% - 80px)', paddingLeft: '6rem', overflow: 'hidden', pointerEvents: 'auto' }}>
              <SettingsView />
            </div>
          )}
        </div>
      </div>

      {/* Vertical Navigation Toolbar */}
      <div className="dashboard-nav-toolbar">
         <button onClick={() => setCurrentView('shopping')} style={getBtnStyle(currentView === 'shopping')} title="Courses">
            <ShoppingCart size={24} />
         </button>

         <button onClick={() => setCurrentView('events')} style={getBtnStyle(currentView === 'events')} title="Événements">
            <CalendarDays size={24} />
         </button>

         <button onClick={() => setCurrentView('floorplan')} style={getBtnStyle(currentView === 'floorplan')} title="Plan 3D">
            <Map size={24} />
         </button>

         {/* Separator if floors exist */}
         {floors.length > 1 && <div style={{ height: '1px', background: 'var(--glass-border)', margin: '0.25rem 0', width: '100%' }} />}

         {/* Floors */}
         {floors.length > 1 && floors.slice().reverse().map(floor => (
           <button 
             key={floor.id} 
             onClick={() => {
                setActiveFloorId(floor.id);
                setCurrentView('floorplan');
             }} 
             style={{
               ...getBtnStyle(currentView === 'floorplan' && activeFloorId === floor.id),
               fontWeight: 600, fontSize: '1.2rem'
             }} 
             title={floor.name}
           >
             {floor.name.charAt(0).toUpperCase()}
           </button>
         ))}

         <div style={{ height: '1px', background: 'var(--glass-border)', margin: '0.25rem 0' }} />

         {/* Settings */}
         <button onClick={() => currentView === 'settings' ? setCurrentView('floorplan') : setCurrentView('settings')} style={{
            ...getBtnStyle(currentView === 'settings'),
            background: currentView === 'settings' ? 'var(--accent-cyan)' : 'linear-gradient(135deg, rgba(20, 184, 166, 0.2), rgba(6, 182, 212, 0.2))',
         }} title="Paramètres">
            {currentView === 'settings' ? <ArrowLeft size={24} color={currentView === 'settings' ? '#000' : 'var(--accent-cyan)'} /> : <Settings size={24} color={currentView === 'settings' ? '#000' : 'var(--accent-cyan)'} />}
         </button>
      </div>

    </div>
  );
}

export default App;
