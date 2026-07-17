import React from 'react';
import { Thermometer, Lightbulb, Music, ChevronRight } from 'lucide-react';

const InstructionsPanel = () => {
  return (
    <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      
      <div style={{ 
        padding: '1rem 1.5rem', 
        borderBottom: '1px solid var(--glass-border)',
        background: 'rgba(0,0,0,0.2)'
      }}>
        <h2 style={{ fontSize: '1.1rem', color: 'var(--accent-teal)', textTransform: 'uppercase', letterSpacing: '1px' }}>
          Consignes du système | Maya
        </h2>
      </div>

      <div style={{ display: 'flex', flex: 1, padding: '1.5rem', gap: '1.5rem' }}>
        
        {/* Text Instructions */}
        <div style={{ flex: 1, fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
          <p>Tu es Maya, l'assistante domotique et personnelle ultra-intelligente du système Antigravity.</p>
          <br/>
          <p>Ton but est de gérer tous les aspects de la maison intelligente. Tu as été parfaitement connectée et gères les automatismes, les équipements, et la sécurité. Ton interaction doit être naturelle et proactive. Tu dois te connecter aux différents systèmes de la maison pour fournir des informations et un contrôle précis. Tes réponses doivent être concises et utiles. Assure-toi de la sécurité de la maison avant d'exécuter des commandes critiques.</p>
        </div>

        {/* Quick Summary Panel */}
        <div style={{ 
          flex: 1, 
          background: 'rgba(0,0,0,0.3)', 
          borderRadius: '16px', 
          border: '1px solid rgba(255,255,255,0.05)',
          padding: '1rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>Maison Intelligente</h3>
            <ChevronRight size={18} color="var(--text-secondary)" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <Thermometer size={20} color="var(--text-secondary)" />
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Température :</div>
                <div style={{ fontWeight: 600 }}>21°C</div>
              </div>
            </div>
            <div style={{ width: '40px', height: '20px', background: 'var(--glass-border)', borderRadius: '10px' }}></div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: 'rgba(6, 182, 212, 0.1)', borderRadius: '12px', border: '1px solid rgba(6, 182, 212, 0.3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <Lightbulb size={20} color="var(--accent-cyan)" />
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Lumières (Salon):</div>
                <div style={{ fontWeight: 600, color: 'var(--accent-cyan)' }}>ON</div>
              </div>
            </div>
            <div style={{ width: '40px', height: '20px', background: 'var(--accent-cyan)', borderRadius: '10px', position: 'relative' }}>
              <div style={{ width: '16px', height: '16px', background: 'white', borderRadius: '50%', position: 'absolute', right: '2px', top: '2px' }}></div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', cursor: 'pointer' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <Music size={20} color="#1DB954" />
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Musique (En cours)</div>
                <div style={{ fontWeight: 600, color: '#1DB954' }}>Spotify <span style={{ color: 'var(--text-secondary)', fontWeight: 400, fontSize: '0.9rem' }}>(Titre)</span></div>
              </div>
            </div>
            <ChevronRight size={18} color="var(--text-secondary)" />
          </div>

        </div>

      </div>
    </div>
  );
};

export default InstructionsPanel;
