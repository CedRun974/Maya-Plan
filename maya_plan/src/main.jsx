import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { HomeAssistantProvider } from './components/HomeAssistantProvider.jsx'
import { TuyaProvider } from './components/TuyaProvider.jsx'
import { fetchConfig, saveConfig } from './utils/serverConfig.js'

const initApp = async () => {
  try {
    const config = await fetchConfig();
    let needsSave = false;
    const localConfigToSync = {};

    // 1. Récupérer la configuration locale qui n'est pas encore sur le serveur
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('maya_') && config[key] === undefined) {
        let val = localStorage.getItem(key);
        try { val = JSON.parse(val); } catch(e) {}
        localConfigToSync[key] = val;
        needsSave = true;
      }
    }

    // 2. Si on a trouvé des données locales, on les envoie au serveur
    if (needsSave) {
      console.log('Migration des paramètres locaux vers le serveur...', localConfigToSync);
      await saveConfig(localConfigToSync);
      // On met à jour l'objet config pour l'appliquer ensuite
      Object.assign(config, localConfigToSync);
    }

    // 3. Appliquer la configuration serveur sur le localStorage
    for (const [key, value] of Object.entries(config)) {
      if (typeof value === 'object') {
        localStorage.setItem(key, JSON.stringify(value));
      } else {
        localStorage.setItem(key, value);
      }
    }
  } catch (err) {
    console.error("Erreur de synchronisation avec le serveur:", err);
  }

  // Interception de toutes les sauvegardes pour les envoyer au serveur
  const originalSetItem = localStorage.setItem;
  localStorage.setItem = function(key, value) {
    originalSetItem.apply(this, arguments);
    if (key.startsWith('maya_')) {
      let parsedValue = value;
      try { parsedValue = JSON.parse(value); } catch(e) {}
      saveConfig({ [key]: parsedValue }).catch(err => console.error("Erreur sauvegarde config:", err));
    }
  };

  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <TuyaProvider>
        <HomeAssistantProvider>
          <App />
        </HomeAssistantProvider>
      </TuyaProvider>
    </StrictMode>,
  );
};

initApp();
