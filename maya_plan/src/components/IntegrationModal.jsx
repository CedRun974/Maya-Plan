import React, { useState } from 'react';
import { X, ChevronRight, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { useTuya } from './TuyaProvider';

const IntegrationModal = ({ isOpen, onClose }) => {
  const [step, setStep] = useState(1);
  const [selectedIntegration, setSelectedIntegration] = useState(null);
  const [keys, setKeys] = useState({ accessId: '', accessSecret: '', region: 'eu', deviceId: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const { checkStatus } = useTuya();

  if (!isOpen) return null;

  const handleNext = () => setStep(step + 1);
  const handleBack = () => setStep(step - 1);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      const apiUrl = import.meta.env.VITE_TUYA_API_URL || './api/tuya';
      const configUrl = apiUrl.replace('/tuya', '/config/tuya');
      const response = await fetch(configUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(keys)
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || "Erreur de configuration");
      }
      
      // Forcer la vérification du statut dans TuyaProvider
      await checkStatus();
      setStep(4); // Succès
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setStep(1);
    setSelectedIntegration(null);
    setKeys({ accessId: '', accessSecret: '', region: 'eu', deviceId: '' });
    setError(null);
    onClose();
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      zIndex: 1000
    }}>
      <div className="glass-panel" style={{
        width: '500px', maxWidth: '90%', minHeight: '400px',
        display: 'flex', flexDirection: 'column',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
      }}>
        
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', borderBottom: '1px solid var(--glass-border)' }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-primary)' }}>
            Ajouter une intégration
          </h2>
          <button onClick={closeModal} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, padding: '1.5rem', overflowY: 'auto' }}>
          
          {step === 1 && (
            <div>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Sélectionnez le service que vous souhaitez intégrer à Maya.</p>
              <div 
                onClick={() => { setSelectedIntegration('tuya'); handleNext(); }}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '1rem', background: 'rgba(255,255,255,0.05)',
                  border: '1px solid var(--glass-border)', borderRadius: '12px',
                  cursor: 'pointer', transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.1)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ width: 40, height: 40, background: '#FF5A00', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', fontWeight: 'bold' }}>
                    T
                  </div>
                  <span style={{ fontSize: '1.1rem', fontWeight: 500 }}>Tuya Smart / Smart Life</span>
                </div>
                <ChevronRight color="var(--text-secondary)" />
              </div>
            </div>
          )}

          {step === 2 && selectedIntegration === 'tuya' && (
            <div>
              <h3 style={{ color: 'var(--accent-teal)', marginTop: 0 }}>Configuration Tuya</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5 }}>
                Pour lier vos appareils Tuya directement à Maya, vous devez créer un projet sur la plateforme développeur de Tuya.
              </p>
              <ol style={{ color: 'var(--text-primary)', fontSize: '0.9rem', lineHeight: 1.6, paddingLeft: '1.2rem' }}>
                <li>Allez sur <a href="https://iot.tuya.com" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-cyan)' }}>iot.tuya.com <ExternalLink size={12} /></a> et créez un compte gratuit.</li>
                <li>Allez dans <b>Cloud</b> > <b>Create Cloud Project</b> (Industrie: Smart Home).</li>
                <li>Dans votre projet, allez dans l'onglet <b>Devices</b> > <b>Link Tuya App Account</b>.</li>
                <li>Scannez le QR Code avec votre application mobile Tuya Smart.</li>
                <li>Récupérez l'<b>Access ID/Client ID</b> et l'<b>Access Secret</b> dans l'onglet Overview de votre projet.</li>
              </ol>
              <button 
                className="glass-button" 
                style={{ width: '100%', padding: '0.75rem', marginTop: '1rem', background: 'var(--accent-cyan)', color: '#fff' }}
                onClick={handleNext}
              >
                J'ai mes clés, continuer
              </button>
            </div>
          )}

          {step === 3 && selectedIntegration === 'tuya' && (
            <div>
              <h3 style={{ marginTop: 0 }}>Saisissez vos clés API Tuya</h3>
              
              {error && (
                <div style={{ padding: '0.75rem', background: 'rgba(239, 68, 68, 0.2)', borderLeft: '4px solid var(--accent-red)', color: 'var(--text-primary)', marginBottom: '1rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <AlertCircle size={16} color="var(--accent-red)" /> {error}
                </div>
              )}

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Access ID / Client ID</label>
                <input 
                  type="text" 
                  value={keys.accessId} 
                  onChange={(e) => setKeys({...keys, accessId: e.target.value})}
                  style={{ width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--glass-border)', color: '#fff', borderRadius: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Access Secret / Client Secret</label>
                <input 
                  type="password" 
                  value={keys.accessSecret} 
                  onChange={(e) => setKeys({...keys, accessSecret: e.target.value})}
                  style={{ width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--glass-border)', color: '#fff', borderRadius: '8px' }}
                />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Région</label>
                <select 
                  value={keys.region} 
                  onChange={(e) => setKeys({...keys, region: e.target.value})}
                  style={{ width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--glass-border)', color: '#fff', borderRadius: '8px' }}
                >
                  <option value="eu">Europe (eu)</option>
                  <option value="us">Amérique (us)</option>
                  <option value="cn">Chine (cn)</option>
                  <option value="in">Inde (in)</option>
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                  ID d'un appareil (Optionnel mais recommandé)
                  <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--accent-yellow)', marginTop: '0.25rem' }}>
                    Nécessaire si la découverte automatique échoue. Trouvez-le dans Tuya IoT > Devices > All Devices.
                  </span>
                </label>
                <input 
                  type="text" 
                  placeholder="Ex: vdevo15870081..."
                  value={keys.deviceId} 
                  onChange={(e) => setKeys({...keys, deviceId: e.target.value})}
                  style={{ width: '100%', padding: '0.75rem', background: 'rgba(0,0,0,0.3)', border: '1px solid var(--glass-border)', color: '#fff', borderRadius: '8px' }}
                />
              </div>
              
              <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                <button className="glass-button" style={{ flex: 1, padding: '0.75rem' }} onClick={handleBack}>Retour</button>
                <button 
                  className="glass-button" 
                  style={{ flex: 2, padding: '0.75rem', background: 'var(--accent-cyan)', color: '#fff', opacity: (!keys.accessId || !keys.accessSecret) ? 0.5 : 1 }}
                  onClick={handleSubmit}
                  disabled={!keys.accessId || !keys.accessSecret || loading}
                >
                  {loading ? 'Connexion...' : 'Sauvegarder et Connecter'}
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '2rem 0' }}>
              <CheckCircle size={64} color="var(--accent-green)" style={{ marginBottom: '1rem' }} />
              <h2 style={{ marginTop: 0, color: 'var(--accent-green)' }}>Intégration réussie !</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Vos clés Tuya ont été sauvegardées. Maya est maintenant connecté à votre compte Tuya.</p>
              <button 
                className="glass-button" 
                style={{ padding: '0.75rem 2rem', marginTop: '2rem', background: 'rgba(255,255,255,0.1)' }}
                onClick={closeModal}
              >
                Fermer
              </button>
            </div>
          )}
          
        </div>
      </div>
    </div>
  );
};

export default IntegrationModal;
