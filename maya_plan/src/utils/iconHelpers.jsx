import React from 'react';
import { 
  Lightbulb, Tv, Fan, Wind, ThermometerSun, Lock, Speaker, Monitor, Wifi, Server, Activity, Blinds, Zap, Coffee
} from 'lucide-react';

export const getIconForEntity = (entity) => {
  if (!entity) return Activity;
  const domain = entity.entity_id.split('.')[0];
  const name = (entity.attributes?.friendly_name || entity.entity_id).toLowerCase();
  
  if (name.includes('pc') || name.includes('ordinateur') || name.includes('mac')) return Monitor;
  if (name.includes('tv') || name.includes('télé') || name.includes('television')) return Tv;
  if (name.includes('ventilateur') || name.includes('fan')) return Fan;
  if (name.includes('hotte') || name.includes('hood')) return Wind;
  if (name.includes('enceinte') || name.includes('sonos') || name.includes('echo') || name.includes('musique')) return Speaker;
  if (name.includes('wifi') || name.includes('routeur') || name.includes('box')) return Wifi;
  if (name.includes('serveur') || name.includes('nas')) return Server;
  if (name.includes('cafeti') || name.includes('coffee') || name.includes('machine à café')) return Coffee;

  if (domain === 'light') return Lightbulb;
  if (domain === 'switch') return Zap;
  if (domain === 'climate') return ThermometerSun;
  if (domain === 'cover') return Blinds;
  if (domain === 'lock') return Lock;
  if (domain === 'media_player') return Speaker;
  
  return Activity;
};
