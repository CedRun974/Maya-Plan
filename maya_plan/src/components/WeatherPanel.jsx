import React, { useState, useEffect } from 'react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { Cloud, Sun, CloudRain, CloudSnow, CloudLightning, Wind, Droplets } from 'lucide-react';

const WeatherPanel = () => {
  const { entities, connected } = useHomeAssistant();
  const [savedEntityId, setSavedEntityId] = useState('');

  useEffect(() => {
    const loadWeather = () => {
      const saved = localStorage.getItem('maya_weather_entity');
      if (saved) setSavedEntityId(saved);
    };
    loadWeather();
    window.addEventListener('maya_weather_updated', loadWeather);
    return () => window.removeEventListener('maya_weather_updated', loadWeather);
  }, []);

  if (!connected || !entities) return null;

  let weatherEntityId = savedEntityId;
  if (!weatherEntityId) {
    const weatherKeys = Object.keys(entities).filter(k => k.startsWith('weather.'));
    const homeWeather = weatherKeys.find(k => k.includes('home') || k.includes('maison'));
    weatherEntityId = homeWeather || weatherKeys[0];
  }

  if (!weatherEntityId) return null;

  const weatherEntity = entities[weatherEntityId];
  if (!weatherEntity) return null;

  const { state, attributes } = weatherEntity;
  const { temperature, humidity, wind_speed, condition } = attributes;

  const getWeatherIcon = (cond) => {
    switch(cond) {
      case 'sunny':
      case 'clear-night':
        return <Sun size={48} color="#fbbf24" />;
      case 'partlycloudy':
      case 'cloudy':
        return <Cloud size={48} color="#9ca3af" />;
      case 'rainy':
      case 'pouring':
        return <CloudRain size={48} color="#3b82f6" />;
      case 'snowy':
      case 'snowy-rainy':
        return <CloudSnow size={48} color="#e5e7eb" />;
      case 'lightning':
      case 'lightning-rainy':
        return <CloudLightning size={48} color="#f59e0b" />;
      case 'windy':
      case 'windy-variant':
        return <Wind size={48} color="#9ca3af" />;
      default:
        return <Cloud size={48} color="#9ca3af" />;
    }
  };

  const translateCondition = (cond) => {
    const translations = {
      'clear-night': 'Nuit claire',
      'cloudy': 'Nuageux',
      'exceptional': 'Exceptionnel',
      'fog': 'Brouillard',
      'hail': 'Grêle',
      'lightning': 'Orage',
      'lightning-rainy': 'Orage pluvieux',
      'partlycloudy': 'Partiellement nuageux',
      'pouring': 'Forte pluie',
      'rainy': 'Pluvieux',
      'snowy': 'Neige',
      'snowy-rainy': 'Neige fondue',
      'sunny': 'Ensoleillé',
      'windy': 'Venteux',
      'windy-variant': 'Vent variable'
    };
    return translations[cond] || cond;
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.5rem',
      padding: '1.25rem',
      background: 'rgba(15, 23, 42, 0.6)',
      borderRadius: '24px',
      border: '1px solid var(--glass-border)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      pointerEvents: 'auto',
      color: 'white',
      width: '165px'
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.25rem' }}>
        {getWeatherIcon(state)}
        <h2 style={{ margin: 0, fontSize: '1.85rem', fontWeight: 300, color: 'var(--text-primary)' }}>
          {temperature}°
        </h2>
        <p style={{ margin: 0, fontSize: '0.95rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
          {translateCondition(state)}
        </p>
      </div>

      <div style={{ height: '1px', background: 'var(--glass-border)', margin: '0.5rem 0' }} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {humidity !== undefined && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <Droplets size={16} color="#3b82f6" /> Humidité
            </div>
            <span>{humidity}%</span>
          </div>
        )}
        {wind_speed !== undefined && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)' }}>
              <Wind size={16} color="#9ca3af" /> Vent
            </div>
            <span>{wind_speed} km/h</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default WeatherPanel;
