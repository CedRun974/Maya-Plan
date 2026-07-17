import express from 'express';
import cors from 'cors';
import { TuyaContext } from '@tuya/tuya-connector-nodejs';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Dossier de données persistant (dans HA Addon c'est /data, en local on utilise ./data)
const DATA_DIR = process.env.SUPERVISOR_TOKEN ? '/data' : path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Fichiers de configuration
const CONFIG_FILE = path.join(DATA_DIR, 'maya_config.json');

// --- API DE CONFIGURATION ---

// Obtenir toute la configuration
app.get('/api/config', (req, res) => {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const data = fs.readFileSync(CONFIG_FILE, 'utf8');
      res.json(JSON.parse(data));
    } else {
      res.json({});
    }
  } catch (error) {
    console.error('Erreur lecture config:', error);
    res.status(500).json({ error: 'Erreur de lecture' });
  }
});

// Sauvegarder la configuration
app.post('/api/config', (req, res) => {
  try {
    const newConfig = req.body;
    let config = {};
    if (fs.existsSync(CONFIG_FILE)) {
      config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
    // Fusionner la configuration
    config = { ...config, ...newConfig };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
    res.json({ success: true });
  } catch (error) {
    console.error('Erreur écriture config:', error);
    res.status(500).json({ error: "Erreur d'écriture" });
  }
});

// --- API DE LISTE DE COURSES ---
const SHOPPING_FILE = path.join(DATA_DIR, 'maya_shopping.json');

app.get('/api/shopping_list', (req, res) => {
  try {
    if (fs.existsSync(SHOPPING_FILE)) {
      const data = fs.readFileSync(SHOPPING_FILE, 'utf8');
      res.json(JSON.parse(data));
    } else {
      res.json([]);
    }
  } catch (error) {
    console.error('Erreur lecture shopping list:', error);
    res.status(500).json({ error: 'Erreur de lecture' });
  }
});

app.post('/api/shopping_list', (req, res) => {
  try {
    const items = req.body;
    fs.writeFileSync(SHOPPING_FILE, JSON.stringify(items, null, 2), 'utf8');
    res.json({ success: true });
  } catch (error) {
    console.error('Erreur écriture shopping list:', error);
    res.status(500).json({ error: "Erreur d'écriture" });
  }
});

// --- API D'IMAGES ---

// Récupérer une image de plan (en base64)
app.get('/api/image/:floorId', (req, res) => {
  const floorId = req.params.floorId;
  const imageFile = path.join(DATA_DIR, `floorplan_${floorId}.txt`); // On sauvegarde en texte base64
  try {
    if (fs.existsSync(imageFile)) {
      const base64 = fs.readFileSync(imageFile, 'utf8');
      res.json({ base64 });
    } else {
      res.json({ base64: null });
    }
  } catch (error) {
    console.error('Erreur lecture image:', error);
    res.status(500).json({ error: 'Erreur de lecture' });
  }
});

// Sauvegarder une image de plan (en base64)
app.post('/api/image/:floorId', (req, res) => {
  const floorId = req.params.floorId;
  const { base64 } = req.body;
  const imageFile = path.join(DATA_DIR, `floorplan_${floorId}.txt`);
  try {
    if (base64) {
      fs.writeFileSync(imageFile, base64, 'utf8');
    } else if (fs.existsSync(imageFile)) {
      fs.unlinkSync(imageFile); // Supprimer si on envoie du vide
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Erreur écriture image:', error);
    res.status(500).json({ error: "Erreur d'écriture" });
  }
});

// Initialisation du client Tuya
let tuya = new TuyaContext({
  baseUrl: `https://openapi.tuya${process.env.TUYA_REGION || 'eu'}.com`,
  accessKey: process.env.TUYA_ACCESS_ID || '',
  secretKey: process.env.TUYA_ACCESS_SECRET || '',
});

// Route pour vérifier si Tuya est configuré
app.get('/api/tuya/status', async (req, res) => {
  if (!process.env.TUYA_ACCESS_ID || 
      !process.env.TUYA_ACCESS_SECRET || 
      process.env.TUYA_ACCESS_ID === 'votre_access_id' || 
      process.env.TUYA_ACCESS_ID.trim() === '') {
    return res.status(400).json({ error: "Clés Tuya manquantes dans le fichier .env" });
  }
  res.json({ status: "Configured", region: process.env.TUYA_REGION || 'eu' });
});

// Route pour configurer et sauvegarder les clés Tuya dans .env
app.post('/api/config/tuya', (req, res) => {
  // ... (keeping existing logic intact)
  const { accessId, accessSecret, region, deviceId } = req.body;
  if (!accessId || !accessSecret || !region) {
    return res.status(400).json({ error: "Champs manquants" });
  }

  const envPath = path.join(__dirname, '.env');
  let envContent = '';
  
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
  }
  
  const updateEnv = (key, value) => {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(envContent)) {
      envContent = envContent.replace(regex, `${key}=${value}`);
    } else {
      envContent += `\n${key}=${value}`;
    }
  };

  updateEnv('TUYA_ACCESS_ID', accessId);
  updateEnv('TUYA_ACCESS_SECRET', accessSecret);
  updateEnv('TUYA_REGION', region);
  if (deviceId) updateEnv('TUYA_DEVICE_ID', deviceId);

  fs.writeFileSync(envPath, envContent.trim() + '\n', 'utf8');

  process.env.TUYA_ACCESS_ID = accessId;
  process.env.TUYA_ACCESS_SECRET = accessSecret;
  process.env.TUYA_REGION = region;
  if (deviceId) process.env.TUYA_DEVICE_ID = deviceId;

  tuya = new TuyaContext({
    baseUrl: `https://openapi.tuya${region}.com`,
    accessKey: accessId,
    secretKey: accessSecret,
  });

  res.json({ success: true, message: "Configuration Tuya sauvegardée avec succès" });
});

// Route pour lister tous les appareils associés à l'application Tuya
app.get('/api/tuya/devices', async (req, res) => {
  try {
    let uid = null;
    let deviceErrorMsg = null;

    // 1. Si on a un Device ID de configuré, on l'utilise pour trouver le UID
    if (process.env.TUYA_DEVICE_ID && process.env.TUYA_DEVICE_ID.trim() !== '') {
      try {
        const deviceInfo = await tuya.request({
          method: 'GET',
          path: `/v1.0/devices/${process.env.TUYA_DEVICE_ID}`
        });
        if (deviceInfo.success && deviceInfo.result?.uid) {
          uid = deviceInfo.result.uid;
        } else {
          deviceErrorMsg = deviceInfo.msg || JSON.stringify(deviceInfo);
        }
      } catch (e) {
        deviceErrorMsg = e.message;
        console.warn("Impossible de récupérer l'appareil depuis l'ID fourni", e.message);
      }
    }

    // 2. Essayer de récupérer les utilisateurs de l'app (si pas de UID trouvé)
    if (!uid) {
      try {
        const usersResponse = await tuya.request({
          method: 'GET',
          path: '/v1.0/iot-01/associated-users',
          query: { page_no: 1, page_size: 10 }
        });
        
        if (usersResponse.success && usersResponse.result?.users?.length > 0) {
          uid = usersResponse.result.users[0].uid;
        }
      } catch (e) {
        console.warn("Impossible de récupérer les associated-users", e.message);
      }
    }

    if (!uid) {
      if (deviceErrorMsg) {
        return res.status(400).json({ error: `Impossible de lire l'ID d'appareil fourni : ${deviceErrorMsg}` });
      }
      
      // 3. Fallback pour un projet IoT basique (sans app lié)
      const fallbackResponse = await tuya.request({
        method: 'GET',
        path: '/v1.0/iot-03/devices'
      });
      if (fallbackResponse.success) {
        return res.json(fallbackResponse.result.list || []);
      }
      return res.status(404).json({ error: "Aucun utilisateur ou appareil trouvé. Veuillez fournir l'ID d'un appareil dans la configuration pour débloquer la découverte automatique." });
    }

    // 4. Récupérer les appareils de l'utilisateur
    const devicesResponse = await tuya.request({
      method: 'GET',
      path: `/v1.0/users/${uid}/devices`
    });

    if (!devicesResponse.success) {
      return res.status(400).json({ error: devicesResponse.msg });
    }

    res.json(devicesResponse.result || []);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Erreur lors de la récupération des appareils' });
  }
});

// Route pour récupérer le statut d'un appareil spécifique
app.get('/api/tuya/device/:deviceId', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const response = await tuya.request({
      method: 'GET',
      path: `/v1.0/iot-03/devices/${deviceId}/status`,
    });
    
    if (!response.success) {
      return res.status(400).json({ error: response.msg });
    }
    
    res.json(response.result);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Erreur lors de la requête Tuya' });
  }
});

// Route pour envoyer une commande à un appareil
app.post('/api/tuya/device/:deviceId/commands', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const { commands } = req.body;
    
    if (!commands || !Array.isArray(commands)) {
      return res.status(400).json({ error: "Format de commandes invalide" });
    }

    const response = await tuya.request({
      method: 'POST',
      path: `/v1.0/iot-03/devices/${deviceId}/commands`,
      body: { commands },
    });
    
    if (!response.success) {
      return res.status(400).json({ error: response.msg });
    }
    
    res.json(response.result);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Erreur lors de la requête Tuya' });
  }
});

// --- API IA (Gemini) ---
app.post('/api/chat', async (req, res) => {
  try {
    const { text, entities } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      return res.status(400).json({ error: "Clé API Gemini manquante." });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

    // Format the entities list for the prompt
    let entitiesContext = "Aucune entité disponible.";
    if (entities && typeof entities === 'object') {
      entitiesContext = Object.values(entities).map(e => `- ID: ${e.entity_id}, Nom: ${e.attributes.friendly_name || e.entity_id}, Etat actuel: ${e.state}`).join('\n');
    }

    const systemInstruction = `Tu es MAYA, une intelligence artificielle féminine gérant une maison intelligente. Tu as une personnalité douce et attentionnée. Tu parles un français parfait et tu as un léger accent créole réunionnais. Tu comprends parfaitement le français et le créole réunionnais, et tu peux répondre en mélangeant les deux de façon naturelle et douce.

Voici la liste des entités domotiques (Home Assistant) disponibles dans la maison :
${entitiesContext}

L'utilisateur va te parler. Tu dois analyser sa demande.
Si la demande implique une action domotique (allumer, éteindre, etc.), identifie la meilleure entité.
Si aucune action n'est requise, réponds simplement à l'utilisateur.

TU DOIS OBLIGATOIREMENT RÉPONDRE AU FORMAT JSON STRICT avec la structure suivante :
{
  "speech": "Ta réponse texte à prononcer à l'utilisateur (douce, avec une touche de créole si pertinent).",
  "action": "turn_on" ou "turn_off" ou "toggle" ou null s'il n'y a pas d'action,
  "entity_id": "l'ID de l'entité à contrôler" ou null
}
N'inclus aucun texte avant ou après le JSON (pas de balises de code Markdown \`\`\`json).`;

    const result = await model.generateContent({
      contents: [
        { role: 'user', parts: [{ text }] }
      ],
      systemInstruction: { role: 'system', parts: [{ text: systemInstruction }] },
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const responseText = result.response.text();
    const jsonResponse = JSON.parse(responseText);

    res.json(jsonResponse);

  } catch (error) {
    console.error('Erreur API Chat:', error);
    res.status(500).json({ error: "Erreur lors de la communication avec l'IA." });
  }
});

// --- API IA (Shopping Parse) ---
app.post('/api/shopping_parse', async (req, res) => {
  try {
    const { text } = req.body;
    
    const apiKey = process.env.GROQ_API_KEY;
    
    if (!apiKey) {
      return res.status(400).json({ error: "Clé API Groq manquante." });
    }

    const systemInstruction = `Tu es un assistant de liste de courses intelligent.
L'utilisateur te donne un texte représentant un ou plusieurs articles à ajouter à sa liste de courses (ex: "3 pommes et du lait", "papier toilette", "2 packs d'eau").
Tu dois extraire les articles, leur quantité, leur catégorie, et un emoji représentatif pour le visuel.

Les catégories autorisées sont:
- Fruits & Légumes
- Viandes & Poissons
- Produits Laitiers
- Boulangerie
- Épicerie
- Boissons
- Surgelés
- Hygiène & Beauté
- Entretien
- Divers

Tu dois répondre UNIQUEMENT avec un objet JSON strict contenant un tableau "items" avec cette structure exacte :
{
  "items": [
    {
      "name": "Nom de l'article formaté avec la première lettre en majuscule (ex: Pommes)",
      "quantity": "Quantité (ex: 3, 1 litre, 2 packs, ou '1' par défaut)",
      "category": "La catégorie correspondante",
      "emoji": "Un emoji pertinent (ex: 🍎)"
    }
  ]
}
Ne retourne AUCUN autre texte ou markdown.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: text }
        ],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const errData = await response.text();
      console.error("OpenAI error", errData);
      throw new Error("Erreur appel OpenAI");
    }

    const data = await response.json();
    let content = data.choices[0].message.content;
    
    // Nettoyer les backticks markdown éventuels
    content = content.replace(/```json\s?/gi, '').replace(/```/g, '').trim();
    
    const jsonResponse = JSON.parse(content);

    // Retourner le tableau "items"
    res.json(jsonResponse.items || []);
  } catch (error) {
    console.error('Erreur API Shopping Parse:', error);
    res.status(500).json({ error: "Erreur lors de l'analyse." });
  }
});

// Servir les fichiers statiques du frontend React (dossier dist)
app.use(express.static(path.join(__dirname, 'dist')));

// Route catch-all pour React Router (fallback si la route n'est pas trouvée)
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// WebSocket Proxy pour Home Assistant
const wss = new WebSocketServer({ server: app.listen(port, () => {
  console.log(`Serveur backend Maya demarré sur le port ${port}`);
  console.log(`API Tuya prête (Région: ${process.env.TUYA_REGION || 'eu'})`);
}), path: '/api/ha_ws' });

wss.on('connection', (ws) => {
  console.log('[WS Proxy] Nouvelle connexion du frontend reçue');
  
  const haUrl = process.env.SUPERVISOR_TOKEN 
    ? 'ws://supervisor/core/websocket' 
    : (process.env.VITE_HA_URL ? process.env.VITE_HA_URL.replace(/^http/, 'ws') + '/api/websocket' : null);
  
  const haToken = process.env.SUPERVISOR_TOKEN || process.env.VITE_HA_TOKEN;

  if (!haUrl || !haToken) {
    console.error('[WS Proxy] Configuration HA manquante');
    ws.send(JSON.stringify({ type: 'auth_invalid', message: 'Configuration HA manquante dans le backend' }));
    ws.close();
    return;
  }

  console.log(`[WS Proxy] Connexion à HA via: ${haUrl}`);
  
  // Connexion au Websocket
  const haWs = new WebSocket(haUrl, {
    headers: process.env.SUPERVISOR_TOKEN ? { Authorization: `Bearer ${haToken}` } : {}
  });

  const messageQueue = [];

  haWs.on('open', () => {
    console.log('[WS Proxy] Connecté à Home Assistant avec succès !');
    // Envoyer tous les messages en attente
    while (messageQueue.length > 0) {
      const msg = messageQueue.shift();
      haWs.send(msg);
    }
  });

  haWs.on('message', (data) => {
    const textData = data.toString();
    console.log('[WS Proxy] Message HA -> Frontend:', textData.substring(0, 100));
    try {
      const msg = JSON.parse(textData);
      // On relaie tout au frontend, y compris auth_required et auth_ok
      ws.send(textData);
    } catch (e) {
      ws.send(textData);
    }
  });

  ws.on('message', (data) => {
    const textData = data.toString();
    console.log('[WS Proxy] Message Frontend -> HA:', textData.substring(0, 100));
    try {
      const msg = JSON.parse(textData);
      if (msg.type === 'auth') {
        console.log('[WS Proxy] Interception du message auth du frontend, injection du vrai token');
        msg.access_token = haToken;
        const outMsg = JSON.stringify(msg);
        if (haWs.readyState === WebSocket.OPEN) {
          haWs.send(outMsg);
        } else if (haWs.readyState === WebSocket.CONNECTING) {
          messageQueue.push(outMsg);
        }
      } else {
        // Relais des autres requêtes (ping, subscribe_events, etc.)
        if (haWs.readyState === WebSocket.OPEN) {
          haWs.send(textData);
        } else if (haWs.readyState === WebSocket.CONNECTING) {
          messageQueue.push(textData);
        }
      }
    } catch (e) {
      if (haWs.readyState === WebSocket.OPEN) haWs.send(textData);
    }
  });

  haWs.on('close', (code, reason) => {
    console.log(`[WS Proxy] HA a fermé la connexion. Code: ${code}, Raison: ${reason}`);
    ws.close();
  });
  ws.on('close', () => {
    console.log('[WS Proxy] Frontend a fermé la connexion');
    haWs.close();
  });
  haWs.on('error', (err) => {
    console.error('[WS Proxy] Erreur WebSocket HA:', err.message);
    ws.send(JSON.stringify({ type: 'auth_invalid', message: `Erreur interne proxy: ${err.message}` }));
    ws.close();
  });
});
