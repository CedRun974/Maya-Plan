import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react';
import { useHomeAssistant } from './HomeAssistantProvider';

const VoiceAssistant = () => {
  const { entities, callService } = useHomeAssistant();
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  const recognitionRef = useRef(null);

  useEffect(() => {
    // Initialisation de la reconnaissance vocale
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'fr-FR';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onresult = async (event) => {
        const transcript = event.results[0][0].transcript;
        console.log('Utilisateur dit :', transcript);
        setIsListening(false);
        handleUserMessage(transcript);
      };

      recognition.onerror = (event) => {
        console.error('Erreur de reconnaissance vocale:', event.error);
        setIsListening(false);
        if (event.error !== 'aborted') {
          setErrorMsg('Erreur micro: ' + event.error);
          setTimeout(() => setErrorMsg(null), 3000);
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    } else {
      setErrorMsg("Reconnaissance vocale non supportée par ce navigateur.");
    }
  }, []);

  const handleUserMessage = async (text) => {
    setIsThinking(true);
    
    // On extrait juste les infos essentielles des entités pour ne pas surcharger le prompt
    const simpliedEntities = {};
    Object.values(entities).forEach(e => {
      simpliedEntities[e.entity_id] = {
        entity_id: e.entity_id,
        state: e.state,
        attributes: {
          friendly_name: e.attributes.friendly_name
        }
      };
    });

    try {
      const match = window.location.pathname.match(/^\/api\/hassio_ingress\/[^/]+/);
      const basePath = match ? match[0] : window.location.pathname.replace(/\/$/, '');
      const apiUrl = import.meta.env.DEV ? 'http://localhost:3001/api/chat' : `${basePath}/api/chat`;

      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, entities: simpliedEntities })
      });

      if (!res.ok) {
        throw new Error('Erreur API Chat');
      }

      const data = await res.json();
      console.log('Maya répond:', data);
      
      setIsThinking(false);

      // Exécuter l'action domotique si demandée
      if (data.action && data.entity_id) {
        const domain = data.entity_id.split('.')[0];
        // On convertit les actions pour être compatibles avec HA (ex: turn_on)
        await callService(domain, data.action, { entity_id: data.entity_id });
      }

      // Lire la réponse avec la synthèse vocale (Web Speech API par défaut en attendant ElevenLabs)
      if (data.speech) {
        speakText(data.speech);
      }

    } catch (err) {
      console.error(err);
      setIsThinking(false);
      setErrorMsg('Erreur de communication avec Maya.');
      setTimeout(() => setErrorMsg(null), 3000);
    }
  };

  const speakText = (text) => {
    if (!('speechSynthesis' in window)) return;
    
    window.speechSynthesis.cancel(); // Arrêter l'ancienne voix
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = 0.95; // Voix légèrement plus douce/lente
    utterance.pitch = 1.1; // Voix un peu plus aigüe (féminine)
    
    // Essayer de trouver une voix française féminine sympa (Google français ou autre)
    const voices = window.speechSynthesis.getVoices();
    const frVoice = voices.find(v => v.lang.startsWith('fr') && v.name.toLowerCase().includes('female'));
    if (frVoice) {
      utterance.voice = frVoice;
    } else {
      // Fallback sur la première voix FR
      utterance.voice = voices.find(v => v.lang.startsWith('fr')) || null;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      // Pour s'assurer que les voix sont chargées (bug connu sur certains navigateurs)
      window.speechSynthesis.getVoices();
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  // Styles du bouton
  let bgColor = 'linear-gradient(135deg, rgba(20, 184, 166, 0.2), rgba(6, 182, 212, 0.2))';
  let iconColor = 'var(--accent-cyan)';
  let glow = 'none';

  if (isListening) {
    bgColor = 'rgba(239, 68, 68, 0.2)'; // Rouge
    iconColor = '#ef4444';
    glow = '0 0 15px rgba(239, 68, 68, 0.5)';
  } else if (isThinking) {
    bgColor = 'rgba(168, 85, 247, 0.2)'; // Violet
    iconColor = '#a855f7';
    glow = '0 0 15px rgba(168, 85, 247, 0.5)';
  } else if (isSpeaking) {
    bgColor = 'rgba(34, 197, 94, 0.2)'; // Vert
    iconColor = '#22c55e';
    glow = '0 0 15px rgba(34, 197, 94, 0.5)';
  }

  return (
    <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
      <button 
        onClick={toggleListen}
        disabled={isThinking || isSpeaking}
        title="Parler à Maya"
        style={{
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          border: '1px solid var(--glass-border)',
          background: bgColor,
          color: iconColor,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: (isThinking || isSpeaking) ? 'default' : 'pointer',
          transition: 'all 0.3s',
          boxShadow: glow,
        }}
      >
        {isThinking ? (
          <Loader2 size={24} className="animate-spin" />
        ) : isSpeaking ? (
          <Volume2 size={24} className="animate-pulse" />
        ) : isListening ? (
          <Mic size={24} className="animate-pulse" />
        ) : (
          <MicOff size={24} />
        )}
      </button>

      {errorMsg && (
        <div style={{
          position: 'absolute',
          left: '60px',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'rgba(239, 68, 68, 0.9)',
          color: 'white',
          padding: '0.5rem',
          borderRadius: '8px',
          fontSize: '0.8rem',
          whiteSpace: 'nowrap',
          zIndex: 10
        }}>
          {errorMsg}
        </div>
      )}
    </div>
  );
};

export default VoiceAssistant;
