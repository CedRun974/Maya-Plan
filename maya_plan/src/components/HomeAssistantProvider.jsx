import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  createConnection,
  subscribeEntities,
  createLongLivedTokenAuth,
  callService as haCallService
} from 'home-assistant-js-websocket';

const HomeAssistantContext = createContext(null);

export const useHomeAssistant = () => {
  const context = useContext(HomeAssistantContext);
  if (!context) {
    throw new Error('useHomeAssistant must be used within a HomeAssistantProvider');
  }
  return context;
};

export const HomeAssistantProvider = ({ children }) => {
  const [connection, setConnection] = useState(null);
  const [entities, setEntities] = useState({});
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let conn;

    const connectToHA = async () => {
      try {
        // Construire l'URL relative du backend
        const match = window.location.pathname.match(/^\/api\/hassio_ingress\/[^/]+/);
        const basePath = match ? match[0] : window.location.pathname.replace(/\/$/, '');
        
        const wsUrl = import.meta.env.DEV 
          ? 'ws://localhost:3001/api/ha_ws' 
          : `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}${basePath}/api/ha_ws`;

        // On utilise un jeton bidon car le proxy va l'intercepter et injecter le vrai
        const dummyAuth = createLongLivedTokenAuth(window.location.origin, 'dummy_token');
        
        // On force le SDK à utiliser notre URL WebSocket backend au lieu de l'URL par défaut de HA
        Object.defineProperty(dummyAuth, 'wsUrl', { get: () => wsUrl });

        conn = await createConnection({ auth: dummyAuth });
        
        setConnection(conn);
        setConnected(true);

        // Souscription aux entités (mise à jour en temps réel)
        subscribeEntities(conn, (ent) => {
          setEntities(ent);
        });

        conn.addEventListener('disconnected', () => setConnected(false));
        conn.addEventListener('ready', () => setConnected(true));

      } catch (err) {
        console.error("Erreur de connexion à Home Assistant:", err);
        // Si c'est un code d'erreur HA (1, 2, 3, 4), l'afficher. Sinon afficher le message d'erreur.
        let errMsg = "Vérifiez vos identifiants.";
        if (err === 1) errMsg = "Erreur de connexion (ERR_CANNOT_CONNECT)";
        if (err === 2) errMsg = "Auth Invalide (ERR_INVALID_AUTH)";
        if (err === 3) errMsg = "Connexion perdue (ERR_CONNECTION_LOST)";
        if (err === 4) errMsg = "Hôte requis (ERR_HASS_HOST_REQUIRED)";
        
        setError(`Impossible de se connecter. Erreur : ${errMsg} [Code: ${err}]`);
      }
    };

    connectToHA();

    return () => {
      if (conn) {
        conn.close();
      }
    };
  }, []);

  const callService = async (domain, service, serviceData = {}, target = {}) => {
    if (!connection) {
      console.warn("Home Assistant n'est pas connecté.");
      return;
    }

    try {
      const activeId = localStorage.getItem('maya_active_profile');
      const savedProfiles = localStorage.getItem('maya_profiles');
      let profileName = 'Inconnu';
      if (activeId && savedProfiles) {
        const profiles = JSON.parse(savedProfiles);
        const active = profiles.find(p => p.id === activeId);
        if (active) profileName = active.name;
      }
      
      const entityId = serviceData?.entity_id || target?.entity_id;
      if (entityId) {
        let actionLog = JSON.parse(localStorage.getItem('maya_action_log') || '{}');
        const ids = Array.isArray(entityId) ? entityId : [entityId];
        ids.forEach(id => {
          actionLog[id] = {
            profileName,
            timestamp: Date.now()
          };
        });
        localStorage.setItem('maya_action_log', JSON.stringify(actionLog));
      }
    } catch (e) {
      console.error("Erreur lors de l'enregistrement de l'action", e);
    }

    try {
      await haCallService(connection, domain, service, serviceData, target);
    } catch (err) {
      console.error(`Erreur lors de l'appel au service ${domain}.${service}:`, err);
      setError(`Erreur: Impossible de contrôler ${serviceData?.entity_id || target?.entity_id || domain}. L'entité n'existe peut-être pas.`);
      setTimeout(() => setError(null), 5000);
    }
  };

  return (
    <HomeAssistantContext.Provider value={{ entities, connected, callService, error }}>
      {children}
    </HomeAssistantContext.Provider>
  );
};
