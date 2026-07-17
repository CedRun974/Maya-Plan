import React, { createContext, useContext, useState, useEffect } from 'react';

const TuyaContext = createContext(null);

export const useTuya = () => {
  const context = useContext(TuyaContext);
  if (!context) {
    throw new Error('useTuya must be used within a TuyaProvider');
  }
  return context;
};

export const TuyaProvider = ({ children }) => {
  const [tuyaStatus, setTuyaStatus] = useState('loading'); // 'loading', 'configured', 'missing_keys'
  const [entities, setEntities] = useState({});
  const [deviceList, setDeviceList] = useState([]);
  const [error, setError] = useState(null);

  const apiUrl = import.meta.env.VITE_TUYA_API_URL || './api/tuya';

  const checkStatus = async () => {
    try {
      const response = await fetch(`${apiUrl}/status`);
      const data = await response.json();
      
      if (!response.ok) {
        setTuyaStatus('missing_keys');
        setError(data.error || "Configuration Tuya manquante");
      } else {
        setTuyaStatus('configured');
        setError(null);
      }
    } catch (err) {
      setTuyaStatus('error');
      setError("Le serveur backend Maya n'est pas en cours d'exécution ou est inaccessible.");
      console.error("Tuya backend error:", err);
    }
  };

  // Vérifier la configuration au démarrage
  useEffect(() => {
    checkStatus();
  }, [apiUrl]);

  // Récupérer la liste de tous les appareils
  const fetchAllDevices = async () => {
    if (tuyaStatus !== 'configured') return;
    try {
      const response = await fetch(`${apiUrl}/devices`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error);
      }
      
      setDeviceList(data);
      
      // Initialize their states in `entities` format
      data.forEach(device => {
        if (!entities[device.id]) {
          fetchDeviceStatus(device.id);
        }
      });
    } catch (err) {
      console.error("Erreur fetch all Tuya devices:", err);
      setError(`Erreur liste appareils: ${err.message}`);
    }
  };

  useEffect(() => {
    if (tuyaStatus === 'configured') {
      fetchAllDevices();
    }
  }, [tuyaStatus]);

  // Fonction pour récupérer l'état d'un appareil manuellement
  const fetchDeviceStatus = async (deviceId) => {
    if (tuyaStatus !== 'configured') return;
    
    try {
      const response = await fetch(`${apiUrl}/device/${deviceId}`);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error);
      }
      
      // Stocker l'état dans un format similaire à Home Assistant
      // Tuya retourne un tableau de statuts: [{code: 'switch_led', value: true}, ...]
      setEntities(prev => ({
        ...prev,
        [deviceId]: {
          id: deviceId,
          states: data,
          // on simule 'state' global si on trouve un switch principal
          state: data.find(s => s.code.includes('switch') || s.code === 'work_state')?.value ? 'on' : 'off'
        }
      }));
      
    } catch (err) {
      console.error(`Erreur fetch Tuya ${deviceId}:`, err);
    }
  };

  // Fonction pour envoyer une commande
  const sendCommand = async (deviceId, commands) => {
    try {
      // Optimistic update pour une meilleure réactivité
      if (commands.length > 0 && typeof commands[0].value === 'boolean') {
        setEntities(prev => ({
          ...prev,
          [deviceId]: {
            ...prev[deviceId],
            state: commands[0].value ? 'on' : 'off'
          }
        }));
      }

      const response = await fetch(`${apiUrl}/device/${deviceId}/commands`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commands })
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error);
      }
      
      // Rafraîchir l'état complet après la commande
      setTimeout(() => fetchDeviceStatus(deviceId), 1000);
      
    } catch (err) {
      console.error(`Erreur contrôle Tuya ${deviceId}:`, err);
      setError(`Erreur de contrôle: ${err.message}`);
      setTimeout(() => setError(null), 5000);
    }
  };

  return (
    <TuyaContext.Provider value={{ entities, deviceList, tuyaStatus, sendCommand, fetchDeviceStatus, fetchAllDevices, error, checkStatus }}>
      {children}
    </TuyaContext.Provider>
  );
};
