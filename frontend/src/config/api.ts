const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
const explicitDemoFlag = (import.meta.env.VITE_DEMO_MODE || '').trim().toLowerCase();

const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '[::1]');

export const IS_DEMO_MODE: boolean =
  explicitDemoFlag === 'true' ||
  (explicitDemoFlag !== 'false' && !configuredBaseUrl && !isLocalHost);

export const API_BASE_URL: string = configuredBaseUrl || 'http://localhost:8080/api';
