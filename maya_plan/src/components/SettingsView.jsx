import React, { useState } from 'react';
import { Search, Filter, Plus } from 'lucide-react';
import IntegrationGrid from './IntegrationGrid';
import DeviceList from './DeviceList';
import HAEntitySelector from './HAEntitySelector';
import PlanSettings from './PlanSettings';
import ProfileSettings from './ProfileSettings';
import WeatherSettings from './WeatherSettings';
import EventsSettings from './EventsSettings';

const SettingsView = () => {
  const [activeTab, setActiveTab] = useState('entites');

  const tabs = [
    { id: 'entites', label: 'Entités' },
    { id: 'plan', label: 'Plan 3D' },
    { id: 'profils', label: 'Profils' },
    { id: 'widgets', label: 'Widgets' },
    { id: 'evenements', label: 'Événements' }
  ];

  return (
    <div className="glass-panel" style={{ 
      flex: 1, 
      display: 'flex', 
      flexDirection: 'column',
      overflow: 'hidden',
      height: '100%',
      position: 'relative'
    }}>
      
      {/* Settings Header / Tabs */}
      <div style={{ 
        display: 'flex',
        borderBottom: '1px solid var(--glass-border)',
        background: 'rgba(0,0,0,0.2)',
        padding: '0 2rem'
      }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: 'transparent',
              border: 'none',
              borderBottom: activeTab === tab.id ? '2px solid var(--accent-cyan)' : '2px solid transparent',
              color: activeTab === tab.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              padding: '1.5rem 1rem',
              cursor: 'pointer',
              fontWeight: activeTab === tab.id ? 600 : 500,
              fontSize: '1rem',
              transition: 'all 0.2s',
              marginRight: '1rem'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div style={{ 
        flex: 1, 
        overflowY: 'auto', 
        padding: '0 2rem 2rem 2rem', /* adjusted padding bottom since FAB is gone */
      }}>
        {activeTab === 'entites' && <HAEntitySelector />}
        {activeTab === 'plan' && <PlanSettings />}
        {activeTab === 'profils' && <ProfileSettings />}
        {activeTab === 'widgets' && <WeatherSettings />}
        {activeTab === 'evenements' && <EventsSettings />}
      </div>
    </div>
  );
};

export default SettingsView;
