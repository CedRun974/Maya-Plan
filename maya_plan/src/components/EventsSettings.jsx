import React, { useState, useEffect } from 'react';
import { Calendar, Trash2, Plus, CalendarDays, Trash, Gift, HeartPulse } from 'lucide-react';

const EventsSettings = () => {
  const [events, setEvents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newEvent, setNewEvent] = useState({
    id: '',
    name: '',
    type: 'autre',
    date: '',
    recurrence: 'none'
  });

  useEffect(() => {
    const saved = localStorage.getItem('maya_events');
    if (saved) {
      try {
        setEvents(JSON.parse(saved));
      } catch (e) {}
    }
  }, []);

  const saveEvents = (updatedEvents) => {
    setEvents(updatedEvents);
    localStorage.setItem('maya_events', JSON.stringify(updatedEvents));
    window.dispatchEvent(new Event('maya_events_updated'));
  };

  const handleAddEvent = () => {
    if (!newEvent.name || !newEvent.date) return;
    
    const eventToAdd = {
      ...newEvent,
      id: Date.now().toString(),
    };
    
    saveEvents([...events, eventToAdd]);
    setShowForm(false);
    setNewEvent({
      id: '',
      name: '',
      type: 'autre',
      date: '',
      recurrence: 'none'
    });
  };

  const handleDelete = (id) => {
    saveEvents(events.filter(e => e.id !== id));
  };

  const getEventIcon = (type) => {
    switch (type) {
      case 'poubelle_jaune': return <Trash size={24} color="#eab308" />;
      case 'poubelle_verte': return <Trash size={24} color="#22c55e" />;
      case 'rdv_medical': return <HeartPulse size={24} color="#ef4444" />;
      case 'anniversaire': return <Gift size={24} color="#ec4899" />;
      default: return <Calendar size={24} color="var(--accent-cyan)" />;
    }
  };

  const getEventTypeName = (type) => {
    switch (type) {
      case 'poubelle_jaune': return 'Poubelle Jaune';
      case 'poubelle_verte': return 'Poubelle Verte';
      case 'rdv_medical': return 'RDV Médical';
      case 'anniversaire': return 'Anniversaire';
      default: return 'Autre';
    }
  };

  const getRecurrenceName = (rec) => {
    switch (rec) {
      case 'weekly': return 'Toutes les semaines';
      case 'biweekly': return 'Toutes les 2 semaines';
      case 'monthly': return 'Tous les mois';
      case 'yearly': return 'Tous les ans';
      default: return 'Une seule fois';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Calendar size={28} color="var(--accent-cyan)" />
            Événements & Rappels
          </h2>
          <p style={{ margin: '0.5rem 0 0 0', color: 'var(--text-secondary)' }}>
            Gérez vos rappels de poubelles, rendez-vous et anniversaires.
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            background: showForm ? 'rgba(255,255,255,0.1)' : 'var(--accent-cyan)',
            color: showForm ? 'white' : '#000',
            border: 'none',
            padding: '0.75rem 1.5rem',
            borderRadius: '12px',
            cursor: 'pointer',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            transition: 'all 0.2s'
          }}
        >
          {showForm ? 'Annuler' : <><Plus size={20} /> Ajouter un événement</>}
        </button>
      </div>

      {showForm && (
        <div style={{
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid var(--glass-border)',
          borderRadius: '16px',
          padding: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem'
        }}>
          <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.2rem' }}>Nouvel événement</h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Type d'événement</label>
              <select
                value={newEvent.type}
                onChange={(e) => {
                  const t = e.target.value;
                  let n = newEvent.name;
                  let r = newEvent.recurrence;
                  if (t === 'poubelle_jaune') { n = 'Poubelle Jaune'; r = 'weekly'; }
                  if (t === 'poubelle_verte') { n = 'Poubelle Verte'; r = 'weekly'; }
                  if (t === 'anniversaire') { n = 'Anniversaire de '; r = 'yearly'; }
                  if (t === 'rdv_medical') { n = 'RDV Médical: '; r = 'none'; }
                  setNewEvent({ ...newEvent, type: t, name: n, recurrence: r });
                }}
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--glass-border)',
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  outline: 'none'
                }}
              >
                <option value="poubelle_jaune">Poubelle Jaune</option>
                <option value="poubelle_verte">Poubelle Verte</option>
                <option value="rdv_medical">Rendez-vous médical</option>
                <option value="anniversaire">Anniversaire</option>
                <option value="autre">Autre</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Nom / Description</label>
              <input
                type="text"
                value={newEvent.name}
                onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
                placeholder="Ex: Poubelle Jaune"
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--glass-border)',
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Date de l'événement</label>
              <input
                type="date"
                value={newEvent.date}
                onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--glass-border)',
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <label style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Récurrence</label>
              <select
                value={newEvent.recurrence}
                onChange={(e) => setNewEvent({ ...newEvent, recurrence: e.target.value })}
                style={{
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid var(--glass-border)',
                  color: 'white',
                  padding: '0.75rem',
                  borderRadius: '8px',
                  outline: 'none'
                }}
              >
                <option value="none">Une seule fois</option>
                <option value="weekly">Toutes les semaines</option>
                <option value="biweekly">Toutes les 2 semaines</option>
                <option value="monthly">Tous les mois</option>
                <option value="yearly">Tous les ans</option>
              </select>
            </div>
          </div>

          <button
            onClick={handleAddEvent}
            disabled={!newEvent.name || !newEvent.date}
            style={{
              background: (!newEvent.name || !newEvent.date) ? 'rgba(255,255,255,0.1)' : 'var(--accent-cyan)',
              color: (!newEvent.name || !newEvent.date) ? 'rgba(255,255,255,0.3)' : '#000',
              border: 'none',
              padding: '0.75rem',
              borderRadius: '8px',
              cursor: (!newEvent.name || !newEvent.date) ? 'default' : 'pointer',
              fontWeight: 600,
              alignSelf: 'flex-start'
            }}
          >
            Enregistrer
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px solid var(--glass-border)' }}>
          <CalendarDays size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
          <p>Aucun événement configuré.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {events.map((evt) => (
            <div key={evt.id} style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid var(--glass-border)',
              borderRadius: '16px',
              padding: '1rem 1.5rem',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                  {getEventIcon(evt.type)}
                </div>
                <div>
                  <h4 style={{ margin: 0, color: 'white', fontSize: '1.1rem' }}>{evt.name}</h4>
                  <p style={{ margin: '0.25rem 0 0 0', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    {new Date(evt.date).toLocaleDateString('fr-FR')} • {getEventTypeName(evt.type)} • {getRecurrenceName(evt.recurrence)}
                    {evt.type === 'anniversaire' && ` • ${new Date().getFullYear() - new Date(evt.date).getFullYear()} ans`}
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleDelete(evt.id)}
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#ef4444',
                  padding: '0.5rem',
                  borderRadius: '8px',
                  cursor: 'pointer'
                }}
                title="Supprimer"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EventsSettings;
