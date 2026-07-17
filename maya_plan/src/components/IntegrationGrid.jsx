import React from 'react';
import IntegrationCard from './IntegrationCard';
import { 
  Shield, Tv, Smartphone, HardDrive, Bluetooth, 
  MonitorPlay, Bot, Settings, ListTodo, Calendar, 
  Map, MessageSquare, Sun, Cloud, Car, Zap
} from 'lucide-react';

// Données simulées basées sur Home Assistant
const integrations = [
  { id: 'alarmo', title: 'Alarmo', icon: Shield, color: '#3b82f6', devices: 1 },
  { id: 'androidtv', title: 'Android TV Remote', icon: Tv, color: '#10b981', devices: 2 },
  { id: 'mobileapp', title: 'Application mobile', icon: Smartphone, color: '#38bdf8', devices: 6 },
  { id: 'backup', title: 'Backup', icon: HardDrive, color: '#6366f1', devices: 1 },
  { id: 'bluetooth', title: 'Bluetooth', icon: Bluetooth, color: '#3b82f6', devices: 1 },
  { id: 'browser', title: 'Browser mod', icon: MonitorPlay, color: '#8b5cf6', devices: 1 },
  { id: 'calendar', title: 'Calendrier local', icon: Calendar, color: '#0ea5e9', devices: 1 },
  { id: 'cast', title: 'Google Cast', icon: MonitorPlay, color: '#3b82f6', devices: 7 },
  { id: 'gemini', title: 'Google Gemini', icon: Bot, color: '#ec4899', devices: 4 },
  { id: 'hacs', title: 'HACS', icon: Settings, color: '#0ea5e9', devices: 60 },
  { id: 'supervisor', title: 'Home Assistant Supervisor', icon: Settings, color: '#3b82f6', devices: 12 },
  { id: 'hon', title: 'hOn', subtitle: 'Échec de la configuration', icon: Zap, color: '#ef4444', devices: 2, hasError: true },
  { id: 'imap', title: 'IMAP', icon: MessageSquare, color: '#0ea5e9', devices: 1 },
  { id: 'shopping', title: 'Liste d\'achats', icon: ListTodo, color: '#38bdf8', devices: 1 },
  { id: 'todo', title: 'Liste de tâches locale', icon: ListTodo, color: '#38bdf8', devices: 7 },
  { id: 'weather', title: 'Meteorologisk institutt', icon: Cloud, color: '#0ea5e9', devices: 1 },
  { id: 'ping', title: 'Ping (ICMP)', icon: Map, color: '#3b82f6', devices: 1 },
  { id: 'renault', title: 'Renault', icon: Car, color: '#f59e0b', devices: 2 },
  { id: 'sun', title: 'Soleil', icon: Sun, color: '#f59e0b', devices: 1 },
];

const IntegrationGrid = () => {
  return (
    <div style={{ 
      display: 'grid', 
      gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', 
      gap: '1.5rem',
      padding: '0.5rem'
    }}>
      {integrations.map((integration) => (
        <IntegrationCard
          key={integration.id}
          title={integration.title}
          subtitle={integration.subtitle}
          icon={integration.icon}
          color={integration.color}
          devicesCount={integration.devices}
          hasError={integration.hasError}
        />
      ))}
    </div>
  );
};

export default IntegrationGrid;
