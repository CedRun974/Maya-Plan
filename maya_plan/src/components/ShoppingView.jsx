import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Trash2, Check } from 'lucide-react';

const ShoppingView = () => {
  const [items, setItems] = useState([]);
  const [newItem, setNewItem] = useState('');
  const [newQuantity, setNewQuantity] = useState('1');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const fetchItems = async () => {
      try {
        const response = await fetch('./api/shopping_list');
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            setItems(data);
            setIsLoaded(true);
            return;
          }
        }
      } catch (e) {
        console.error("Erreur récupération liste:", e);
      }
      
      const saved = localStorage.getItem('maya_shopping_list');
      if (saved) {
        try {
          setItems(JSON.parse(saved));
        } catch (e) {}
      }
      setIsLoaded(true);
    };
    fetchItems();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem('maya_shopping_list', JSON.stringify(items));
    fetch('./api/shopping_list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(items)
    }).catch(e => console.error("Erreur sauvegarde liste:", e));
  }, [items, isLoaded]);

  const addItem = async (e) => {
    e.preventDefault();
    if (!newItem.trim() || isProcessing) return;
    
    const textToProcess = newItem.trim();
    const explicitQty = newQuantity;
    setNewItem('');
    setNewQuantity('1');
    setIsProcessing(true);

    try {
      const response = await fetch('./api/shopping_parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToProcess })
      });

      if (!response.ok) throw new Error("API Error");
      
      const parsedItems = await response.json();
      
      const newItemsToAdd = parsedItems.map(pi => ({
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        text: pi.name || textToProcess,
        name: pi.name || textToProcess,
        quantity: explicitQty !== '1' ? explicitQty : (pi.quantity || '1'),
        category: pi.category || 'Divers',
        emoji: pi.emoji || '🛒',
        checked: false
      }));

      setItems(prev => [...newItemsToAdd, ...prev]);

    } catch (error) {
      console.error("Erreur d'analyse IA:", error);
      
      // Extraction basique de la quantité pour le fallback (ex: "3 lait")
      let fallbackQty = explicitQty !== '1' ? explicitQty : '1';
      let fallbackName = textToProcess;
      
      // Si la quantité n'a pas été saisie manuellement, on essaie de la déduire
      if (explicitQty === '1') {
        const qtyMatch = textToProcess.match(/^(\d+)\s+(.*)/);
        if (qtyMatch) {
          fallbackQty = qtyMatch[1];
          fallbackName = qtyMatch[2];
        }
      }

      // Fallback si l'IA échoue ou API non configurée
      setItems(prev => [{ 
        id: Date.now().toString(), 
        text: textToProcess,
        name: fallbackName,
        quantity: fallbackQty,
        category: 'Divers',
        emoji: '🛒',
        checked: false 
      }, ...prev]);
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleItem = (id) => {
    setItems(items.map(item => item.id === id ? { ...item, checked: !item.checked } : item));
  };

  const removeItem = (id) => {
    setItems(items.filter(item => item.id !== id));
  };

  const activeItems = items.filter(i => !i.checked);
  const checkedItems = items.filter(i => i.checked);

  // Grouper les items actifs par catégorie
  const groupedItems = activeItems.reduce((acc, item) => {
    const cat = item.category || 'Divers';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  return (
    <div style={{ padding: '1rem', height: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
        <ShoppingCart size={28} color="var(--accent-cyan)" />
        <h2 style={{ color: 'var(--text-primary)', margin: 0 }}>Liste des courses</h2>
      </div>

      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <form onSubmit={addItem} style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'stretch' }}>
          
          {/* Sélecteur de quantité */}
          <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid var(--glass-border)', opacity: isProcessing ? 0.5 : 1 }}>
            <button type="button" disabled={isProcessing} onClick={() => setNewQuantity(String(Math.max(1, parseInt(newQuantity || 1) - 1)))} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', padding: '0 1rem', height: '100%', cursor: isProcessing ? 'not-allowed' : 'pointer', fontSize: '1.2rem' }}>-</button>
            <input 
              type="number" 
              min="1"
              value={newQuantity}
              onChange={(e) => setNewQuantity(e.target.value)}
              disabled={isProcessing}
              style={{ width: '40px', background: 'transparent', border: 'none', color: 'var(--text-primary)', textAlign: 'center', outline: 'none', fontSize: '1.1rem', fontWeight: 'bold' }}
            />
            <button type="button" disabled={isProcessing} onClick={() => setNewQuantity(String(parseInt(newQuantity || 1) + 1))} style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', padding: '0 1rem', height: '100%', cursor: isProcessing ? 'not-allowed' : 'pointer', fontSize: '1.2rem' }}>+</button>
          </div>

          <input 
            type="text" 
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Nom de l'article (ex: Pommes, Lait...)"
            disabled={isProcessing}
            style={{ 
              flex: '1 1 200px', 
              padding: '0.75rem 1rem', 
              borderRadius: '8px',
              border: '1px solid var(--glass-border)',
              background: 'rgba(0,0,0,0.2)',
              color: 'var(--text-primary)',
              outline: 'none',
              fontSize: '1rem',
              opacity: isProcessing ? 0.5 : 1
            }}
          />
          <button 
            type="submit"
            disabled={isProcessing}
            style={{
              background: 'var(--accent-cyan)',
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              padding: '0.75rem 1.5rem',
              flex: '1 1 auto',
              fontWeight: 'bold',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s',
              opacity: isProcessing ? 0.7 : 1
            }}
          >
            {isProcessing ? <span style={{ fontSize: '1rem' }}>...</span> : <Plus size={20} />}
            Ajouter
          </button>
        </form>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {activeItems.length === 0 && checkedItems.length === 0 && (
           <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '2rem' }}>
             Votre liste de courses est vide.
           </p>
        )}
        
        {Object.entries(groupedItems).map(([category, catItems]) => (
          <div key={category} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h3 style={{ color: 'var(--accent-cyan)', fontSize: '1.1rem', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {category}
            </h3>
            {catItems.map(item => (
              <div key={item.id} className="glass-panel" style={{ display: 'flex', alignItems: 'center', padding: '0.75rem 1rem', gap: '1rem', borderLeft: '4px solid var(--accent-teal)' }}>
                <button onClick={() => toggleItem(item.id)} style={{ background: 'transparent', border: '1px solid var(--text-secondary)', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
                </button>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '1.5rem' }}>{item.emoji || '🛒'}</span>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 500 }}>{item.name || item.text}</span>
                    {(item.quantity && item.quantity !== '1') && (
                      <span style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Quantité: {item.quantity}</span>
                    )}
                  </div>
                </div>
                <button onClick={() => removeItem(item.id)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0 }}>
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
          </div>
        ))}

        {checkedItems.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <h3 style={{ color: 'var(--text-secondary)', marginBottom: '1rem', fontSize: '1rem' }}>Terminés</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {checkedItems.map(item => (
                <div key={item.id} className="glass-panel" style={{ display: 'flex', alignItems: 'center', padding: '0.75rem 1rem', gap: '1rem', opacity: 0.6 }}>
                  <button onClick={() => toggleItem(item.id)} style={{ background: 'var(--accent-teal)', border: 'none', borderRadius: '50%', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
                    <Check size={16} color="#000" />
                  </button>
                  <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '1.5rem', filter: 'grayscale(100%)' }}>{item.emoji || '🛒'}</span>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '1.1rem', textDecoration: 'line-through' }}>{item.name || item.text}</span>
                  </div>
                  <button onClick={() => removeItem(item.id)} style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', flexShrink: 0 }}>
                    <Trash2 size={20} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShoppingView;
