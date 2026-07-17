import React, { useState, useEffect } from 'react';
import { Calendar, CheckCircle2, Trash, AlertTriangle, Gift, HeartPulse } from 'lucide-react';

const EventsWidget = () => {
  const [activeTasks, setActiveTasks] = useState([]);

  const calculateTasks = () => {
    const savedEvents = localStorage.getItem('maya_events');
    const dismissed = JSON.parse(localStorage.getItem('maya_dismissed_events') || '{}');
    
    if (!savedEvents) {
      setActiveTasks([]);
      return;
    }

    try {
      const events = JSON.parse(savedEvents);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const tasks = [];

      const checkMatch = (evtDateStr, targetDate, recurrence) => {
        const parts = evtDateStr.split('-');
        if (parts.length !== 3) return false;
        const evtDate = new Date(parts[0], parts[1] - 1, parts[2]);
        evtDate.setHours(0, 0, 0, 0);

        if (recurrence === 'none') {
          return evtDate.getTime() === targetDate.getTime();
        }

        const diffTime = targetDate.getTime() - evtDate.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return false; // Event hasn't started yet

        if (recurrence === 'weekly') return diffDays % 7 === 0;
        if (recurrence === 'biweekly') return diffDays % 14 === 0;
        if (recurrence === 'monthly') return evtDate.getDate() === targetDate.getDate();
        if (recurrence === 'yearly') return evtDate.getDate() === targetDate.getDate() && evtDate.getMonth() === targetDate.getMonth();
        
        return false;
      };

      events.forEach(evt => {
        // Check for Tomorrow
        if (checkMatch(evt.date, tomorrow, evt.recurrence)) {
          const dateStr = tomorrow.toISOString().split('T')[0];
          const taskKey = `${evt.id}_${dateStr}`;
          
          if (!dismissed[taskKey]) {
            let title = evt.name;
            let subtitle = 'Demain';
            let urgent = false;
            
            if (evt.type === 'poubelle_jaune' || evt.type === 'poubelle_verte') {
              title = `Sortir la ${evt.name.toLowerCase()}`;
              urgent = true;
            } else if (evt.type === 'rdv_medical') {
              title = `Rappel: ${evt.name}`;
            } else if (evt.type === 'anniversaire') {
              const age = tomorrow.getFullYear() - new Date(evt.date).getFullYear();
              title = `🎉 ${evt.name} (${age} ans)`;
            }

            tasks.push({ key: taskKey, id: evt.id, type: evt.type, title, subtitle, urgent, dateStr });
          }
        }

        // Check for Today
        if (checkMatch(evt.date, today, evt.recurrence)) {
          const dateStr = today.toISOString().split('T')[0];
          const taskKey = `${evt.id}_${dateStr}`;
          
          if (!dismissed[taskKey]) {
            let title = evt.name;
            let subtitle = "Aujourd'hui";
            let urgent = false;
            
            if (evt.type === 'poubelle_jaune' || evt.type === 'poubelle_verte') {
              title = `N'oubliez pas de récupérer la ${evt.name.toLowerCase()} !`;
              urgent = true;
            } else if (evt.type === 'anniversaire') {
              const age = today.getFullYear() - new Date(evt.date).getFullYear();
              title = `🎉 ${evt.name} (${age} ans)`;
              urgent = true;
            }

            tasks.push({ key: taskKey, id: evt.id, type: evt.type, title, subtitle, urgent, dateStr });
          }
        }
      });

      setActiveTasks(tasks);
    } catch (e) {
      console.error("Error calculating events", e);
    }
  };

  useEffect(() => {
    calculateTasks();
    const interval = setInterval(calculateTasks, 60000 * 60); // Check every hour
    window.addEventListener('maya_events_updated', calculateTasks);
    return () => {
      clearInterval(interval);
      window.removeEventListener('maya_events_updated', calculateTasks);
    };
  }, []);

  const handleDismiss = (taskKey) => {
    const dismissed = JSON.parse(localStorage.getItem('maya_dismissed_events') || '{}');
    dismissed[taskKey] = true;
    localStorage.setItem('maya_dismissed_events', JSON.stringify(dismissed));
    calculateTasks();
  };

  if (activeTasks.length === 0) return null;

  const getIcon = (type) => {
    switch (type) {
      case 'poubelle_jaune': return <Trash size={20} color="#eab308" />;
      case 'poubelle_verte': return <Trash size={20} color="#22c55e" />;
      case 'rdv_medical': return <HeartPulse size={20} color="#ef4444" />;
      case 'anniversaire': return <Gift size={20} color="#ec4899" />;
      default: return <Calendar size={20} color="var(--accent-cyan)" />;
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      width: '100%'
    }}>
      {activeTasks.map(task => (
        <div
          key={task.key}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(15, 23, 42, 0.6)',
            border: '1px solid var(--glass-border)',
            borderLeft: task.urgent ? '4px solid #ef4444' : '4px solid var(--accent-cyan)',
            padding: '1rem',
            borderRadius: '16px',
            backdropFilter: 'blur(12px)',
            pointerEvents: 'auto',
            boxShadow: task.urgent ? '0 0 15px rgba(239, 68, 68, 0.15)' : 'none',
            minWidth: '250px',
            gap: '1rem'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {getIcon(task.type)}
            <div>
              <div style={{ color: 'white', fontWeight: 600, fontSize: '0.95rem' }}>{task.title}</div>
              <div style={{ color: task.urgent ? '#fca5a5' : 'var(--text-secondary)', fontSize: '0.8rem' }}>{task.subtitle}</div>
            </div>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDismiss(task.key);
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.5rem',
              transition: 'color 0.2s',
              className: 'dismiss-btn'
            }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#22c55e'}
            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-secondary)'}
            title="Marquer comme fait"
          >
            <CheckCircle2 size={24} />
          </button>
        </div>
      ))}
    </div>
  );
};

export default EventsWidget;
