// src/utils/serverConfig.js

const getApiBaseUrl = () => {
  // Use relative path if running in HA Ingress, otherwise construct the URL based on the environment
  const match = window.location.pathname.match(/^\/api\/hassio_ingress\/[^/]+/);
  const basePath = match ? match[0] : window.location.pathname.replace(/\/$/, '');
  
  if (import.meta.env.DEV) {
    return 'http://localhost:3001/api';
  }
  return `${window.location.protocol}//${window.location.host}${basePath}/api`;
};

/**
 * Fetch the global configuration from the server
 * @returns {Promise<Object>}
 */
export const fetchConfig = async () => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/config`);
    if (!res.ok) throw new Error('Failed to fetch config');
    return await res.json();
  } catch (error) {
    console.error('Error fetching config:', error);
    return {};
  }
};

/**
 * Save part or all of the configuration to the server
 * @param {Object} partialConfig 
 * @returns {Promise<boolean>}
 */
export const saveConfig = async (partialConfig) => {
  try {
    const res = await fetch(`${getApiBaseUrl()}/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(partialConfig)
    });
    return res.ok;
  } catch (error) {
    console.error('Error saving config:', error);
    return false;
  }
};
