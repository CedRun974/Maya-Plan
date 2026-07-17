const getApiBaseUrl = () => {
  const match = window.location.pathname.match(/^\/api\/hassio_ingress\/[^/]+/);
  const basePath = match ? match[0] : window.location.pathname.replace(/\/$/, '');
  
  if (import.meta.env.DEV) {
    return 'http://localhost:3001/api';
  }
  return `${window.location.protocol}//${window.location.host}${basePath}/api`;
};

export const saveFloorplanImage = async (base64String, id = 'default') => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/image/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ base64: base64String })
    });
    return res.ok;
  } catch (err) {
    console.error('Erreur sauvegarde image serveur:', err);
    return false;
  }
};

export const loadFloorplanImage = async (id = 'default') => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/image/${id}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.base64;
  } catch (err) {
    console.error('Erreur lecture image serveur:', err);
    return null;
  }
};
