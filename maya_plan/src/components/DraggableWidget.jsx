import React, { useState, useEffect, useRef } from 'react';

const DraggableWidget = ({ id, defaultPosition, children }) => {
  const [pos, setPos] = useState(defaultPosition);
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(`maya_widget_pos_${id}`);
    if (saved) {
      try {
        let p = JSON.parse(saved);
        // Ensure widget is not lost off-screen (especially important on mobile/tablets)
        const margin = 20;
        if (p.x > window.innerWidth - margin) p.x = window.innerWidth - 100;
        if (p.y > window.innerHeight - margin) p.y = window.innerHeight - 100;
        if (p.x < 0) p.x = margin;
        if (p.y < 0) p.y = margin;
        setPos(p);
      } catch (e) {}
    } else {
      // Also check default positions just in case
      let p = { ...defaultPosition };
      const margin = 20;
      if (p.x > window.innerWidth - margin) p.x = window.innerWidth - 150;
      if (p.y > window.innerHeight - margin) p.y = window.innerHeight - 100;
      if (p.x < 0) p.x = margin;
      if (p.y < 0) p.y = margin;
      setPos(p);
    }
  }, [id, defaultPosition]);

  const shouldPreventDrag = (target) => {
    return (
      target.tagName === 'BUTTON' || 
      target.tagName === 'INPUT' || 
      target.closest('button') || 
      target.type === 'range' ||
      target.closest('[data-nodrag="true"]')
    );
  };

  const handleMouseDown = (e) => {
    if (shouldPreventDrag(e.target)) return;
    setIsDragging(true);
    dragRef.current = { startX: e.clientX, startY: e.clientY, initX: pos.x, initY: pos.y };
  };

  const handleTouchStart = (e) => {
    if (shouldPreventDrag(e.target)) return;
    setIsDragging(true);
    const touch = e.touches[0];
    dragRef.current = { startX: touch.clientX, startY: touch.clientY, initX: pos.x, initY: pos.y };
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPos({ x: dragRef.current.initX + dx, y: dragRef.current.initY + dy });
  };

  const handleTouchMove = (e) => {
    if (!isDragging || !dragRef.current) return;
    // Prevent default scrolling when dragging
    if (e.cancelable) e.preventDefault();
    const touch = e.touches[0];
    const dx = touch.clientX - dragRef.current.startX;
    const dy = touch.clientY - dragRef.current.startY;
    setPos({ x: dragRef.current.initX + dx, y: dragRef.current.initY + dy });
  };

  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false);
      localStorage.setItem(`maya_widget_pos_${id}`, JSON.stringify(pos));
    }
  };

  const handleTouchEnd = () => {
    if (isDragging) {
      setIsDragging(false);
      localStorage.setItem(`maya_widget_pos_${id}`, JSON.stringify(pos));
    }
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, pos]); // Need pos in dependencies so handleMouseMove closure gets latest if needed

  return (
    <div 
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      style={{
        position: 'absolute',
        left: typeof pos.x === 'string' ? pos.x : `${pos.x}px`,
        top: typeof pos.y === 'string' ? pos.y : `${pos.y}px`,
        cursor: isDragging ? 'grabbing' : 'grab',
        zIndex: isDragging ? 1000 : 100,
        pointerEvents: 'auto',
        transition: isDragging ? 'none' : 'box-shadow 0.2s',
        boxShadow: isDragging ? '0 10px 25px rgba(0,0,0,0.5)' : 'none',
        borderRadius: '24px',
        touchAction: 'none' // Important for mobile to prevent browser handling touch gestures like pan
      }}
    >
      {/* Visual indicator when dragging */}
      {isDragging && (
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          border: '2px dashed var(--accent-cyan)',
          borderRadius: '24px',
          pointerEvents: 'none',
          zIndex: 10
        }} />
      )}
      {children}
    </div>
  );
};

export default DraggableWidget;
