import React, { useState, useEffect } from 'react';
import { useHomeAssistant } from './HomeAssistantProvider';
import { Music, Play, Pause, SkipForward, SkipBack, X, List, Speaker, Star, Save, Trash2, AlertTriangle } from 'lucide-react';

const SpotifyWidget = () => {
  const { entities, connected, callService } = useHomeAssistant();
  const [entityId, setEntityId] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [customPlaylist, setCustomPlaylist] = useState('');
  const [customPlaylistInput, setCustomPlaylistInput] = useState('');

  useEffect(() => {
    const loadEntity = () => {
      const saved = localStorage.getItem('maya_spotify_entity');
      if (saved) setEntityId(saved);
    };
    loadEntity();
    window.addEventListener('maya_spotify_updated', loadEntity);
    
    const savedCustom = localStorage.getItem('maya_custom_playlist');
    if (savedCustom) setCustomPlaylist(savedCustom);
    
    return () => window.removeEventListener('maya_spotify_updated', loadEntity);
  }, []);

  if (!connected || !entities || !entityId) return null;

  const player = entities[entityId];
  if (!player) return null;

  const { state = 'unknown', attributes = {} } = player;
  const isPlaying = state === 'playing';
  const { media_title, media_artist, entity_picture, source, source_list } = attributes;
  const isIdle = state === 'off' || state === 'idle' || state === 'standby' || state === 'unknown';

  const handlePlayPause = (e) => {
    e.stopPropagation();
    callService('media_player', 'media_play_pause', { entity_id: entityId });
  };

  const handleNext = (e) => {
    e.stopPropagation();
    callService('media_player', 'media_next_track', { entity_id: entityId });
  };

  const handlePrev = (e) => {
    e.stopPropagation();
    callService('media_player', 'media_previous_track', { entity_id: entityId });
  };

  const playPlaylist = (uri) => {
    if (!uri) return;
    callService('media_player', 'play_media', { 
      entity_id: entityId, 
      media_content_type: uri.includes(':track:') ? 'music' : 'playlist', 
      media_content_id: uri 
    });
    setShowModal(false);
  };

  const selectSource = (src) => {
    callService('media_player', 'select_source', {
      entity_id: entityId,
      source: src
    });
  };

  const saveCustomPlaylist = () => {
    let uri = customPlaylistInput.trim();
    if (!uri) return;

    if (uri.includes('collection/tracks')) {
      alert("⚠️ Les 'Titres likés' ne sont malheureusement pas supportés par l'intégration Spotify de Home Assistant.\n\nAstuce : Créez une nouvelle playlist 'Mes favoris' dans Spotify, mettez-y vos titres likés, et copiez le lien de cette nouvelle playlist !");
      return;
    }
    
    // Si c'est une URL web Spotify, la convertir en URI
    if (uri.includes('open.spotify.com')) {
      const match = uri.match(/(playlist|album|track|artist)\/([a-zA-Z0-9]+)/);
      if (match) {
        uri = `spotify:${match[1]}:${match[2]}`;
      } else {
        alert("Lien Spotify non reconnu. Assurez-vous qu'il s'agit d'un lien de playlist, d'album ou d'artiste valide.");
        return;
      }
    }
    
    setCustomPlaylist(uri);
    localStorage.setItem('maya_custom_playlist', uri);
    setCustomPlaylistInput('');
  };

  const removeCustomPlaylist = () => {
    setCustomPlaylist('');
    localStorage.removeItem('maya_custom_playlist');
  };

  const playlists = [
    { name: 'Top 50 France', uri: 'spotify:playlist:37i9dQZEVXbIPWwFssbupI' },
    { name: 'Top 50 Monde', uri: 'spotify:playlist:37i9dQZEVXbMDoHDwVN2tF' },
    { name: 'Chill Hits', uri: 'spotify:playlist:37i9dQZF1DX4WYpdVIPcm4' },
    { name: 'Rock Classics', uri: 'spotify:playlist:37i9dQZF1DWXRqgorJj26U' },
    { name: 'Jazz Vibes', uri: 'spotify:playlist:37i9dQZF1DX0SM0LYsmbMT' },
    { name: 'Rap FR', uri: 'spotify:playlist:37i9dQZF1DWYwEXMAZ8ZHA' },
    { name: 'Classique', uri: 'spotify:playlist:37i9dQZF1DWWEJlNERNdEe' },
    { name: 'Années 80', uri: 'spotify:playlist:37i9dQZF1DX4UtSsGT1Sbe' },
  ];

  return (
    <>
      <div 
        onClick={() => setShowModal(true)}
        style={{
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
          width: '165px',
          position: 'relative',
          overflow: 'hidden',
          cursor: 'pointer',
          transition: 'transform 0.2s, box-shadow 0.2s',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.transform = 'scale(1.02)';
          e.currentTarget.style.boxShadow = '0 0 20px rgba(6, 182, 212, 0.2)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.transform = 'scale(1)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        {/* Background Image with blur */}
        {entity_picture && (
          <div style={{
            position: 'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundImage: `url(${entity_picture})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.2,
            filter: 'blur(10px) brightness(0.5)',
            zIndex: -1
          }} />
        )}

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Music size={16} color="var(--accent-cyan)" />
          <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {source || 'En cours'}
          </span>
        </div>

        {/* Track Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {entity_picture ? (
            <img 
              src={entity_picture} 
              alt="Album Art" 
              style={{ width: '48px', height: '48px', borderRadius: '8px', objectFit: 'cover', boxShadow: '0 4px 6px rgba(0,0,0,0.3)' }} 
            />
          ) : (
            <div style={{ width: '48px', height: '48px', borderRadius: '8px', background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Music size={24} color="var(--text-secondary)" />
            </div>
          )}
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, color: isIdle ? 'var(--text-secondary)' : 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isIdle ? 'Aucun média' : (media_title || 'Inconnu')}
            </div>
            <div style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isIdle ? 'Cliquez pour choisir' : (media_artist || 'Inconnu')}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginTop: '0.5rem' }}>
          <button onClick={handlePrev} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SkipBack size={20} color="var(--text-primary)" />
          </button>
          <button onClick={handlePlayPause} style={{ 
            background: 'var(--accent-cyan)', border: 'none', cursor: 'pointer', padding: '0.5rem', 
            borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 10px rgba(6, 182, 212, 0.4)'
          }}>
            {isPlaying ? <Pause size={20} color="#000" fill="#000" /> : <Play size={20} color="#000" fill="#000" style={{ marginLeft: '2px' }} />}
          </button>
          <button onClick={handleNext} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.25rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SkipForward size={20} color="var(--text-primary)" />
          </button>
        </div>
      </div>

      {/* Music Selection Modal */}
      {showModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(4px)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'auto'
        }}>
          <div style={{
            background: 'rgba(15, 23, 42, 0.95)',
            border: '1px solid var(--glass-border)',
            borderRadius: '24px',
            width: '90%',
            maxWidth: '500px',
            maxHeight: '80vh',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Music size={24} color="var(--accent-cyan)" />
                <h2 style={{ margin: 0, color: 'white', fontSize: '1.25rem' }}>Choisir une musique</h2>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.5rem', color: 'var(--text-secondary)' }}
              >
                <X size={24} />
              </button>
            </div>

            {/* Modal Content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              
              {/* Warning if no source */}
              {(!source_list || source_list.length === 0) && (
                <div style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  padding: '1rem',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  color: '#fca5a5'
                }}>
                  <AlertTriangle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: '1.4' }}>
                    <strong>Aucun appareil actif détecté.</strong> Spotify ne peut pas lancer la musique si aucun appareil (téléphone, enceinte) n'est actif.<br/>
                    <em>Veuillez ouvrir l'application Spotify sur un appareil pour le réveiller.</em>
                  </p>
                </div>
              )}

              {/* Sources */}
              {source_list && source_list.length > 0 && (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                    <Speaker size={18} color="var(--text-secondary)" />
                    <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem' }}>Appareil de lecture</h3>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {source_list.map((src) => (
                      <button
                        key={src}
                        onClick={() => selectSource(src)}
                        style={{
                          background: source === src ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.05)',
                          color: source === src ? '#000' : 'white',
                          border: source === src ? 'none' : '1px solid rgba(255,255,255,0.1)',
                          padding: '0.5rem 1rem',
                          borderRadius: '100px',
                          cursor: 'pointer',
                          fontWeight: 500,
                          transition: 'all 0.2s'
                        }}
                      >
                        {src}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ma Playlist */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <Star size={18} color="var(--accent-cyan)" />
                  <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem' }}>Ma Playlist Personnalisée</h3>
                </div>
                
                {customPlaylist ? (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => playPlaylist(customPlaylist)}
                      style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, rgba(20, 184, 166, 0.2), rgba(6, 182, 212, 0.2))',
                        border: '1px solid var(--accent-cyan)',
                        padding: '1rem',
                        borderRadius: '16px',
                        color: 'var(--accent-cyan)',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.2s',
                        fontWeight: 600
                      }}
                    >
                      <Play size={20} />
                      Lancer ma playlist
                    </button>
                    <button
                      onClick={removeCustomPlaylist}
                      style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        padding: '1rem',
                        borderRadius: '16px',
                        color: '#ef4444',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      title="Supprimer ma playlist"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input 
                      type="text" 
                      placeholder="Lien Spotify (ex: https://open.spotify...)"
                      value={customPlaylistInput}
                      onChange={(e) => setCustomPlaylistInput(e.target.value)}
                      style={{
                        flex: 1,
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        padding: '0.75rem 1rem',
                        borderRadius: '12px',
                        color: 'white',
                        outline: 'none',
                        fontSize: '0.9rem'
                      }}
                    />
                    <button
                      onClick={saveCustomPlaylist}
                      disabled={!customPlaylistInput}
                      style={{
                        background: customPlaylistInput ? 'var(--accent-cyan)' : 'rgba(255,255,255,0.1)',
                        color: customPlaylistInput ? '#000' : 'rgba(255,255,255,0.3)',
                        border: 'none',
                        padding: '0 1rem',
                        borderRadius: '12px',
                        cursor: customPlaylistInput ? 'pointer' : 'default',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Save size={20} />
                    </button>
                  </div>
                )}
              </div>

              {/* Playlists */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                  <List size={18} color="var(--text-secondary)" />
                  <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1rem' }}>Playlists recommandées</h3>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '1rem' }}>
                  {playlists.map((pl) => (
                    <button
                      key={pl.name}
                      onClick={() => playPlaylist(pl.uri)}
                      style={{
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        padding: '1rem',
                        borderRadius: '16px',
                        color: 'white',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.1)';
                        e.currentTarget.style.borderColor = 'var(--accent-cyan)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(255,255,255,0.05)';
                        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
                      }}
                    >
                      <Play size={24} color="var(--accent-cyan)" />
                      <span style={{ fontWeight: 500, textAlign: 'center' }}>{pl.name}</span>
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SpotifyWidget;

