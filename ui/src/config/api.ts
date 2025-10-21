// API Configuration
const getApiUrl = (): string => {
  // In production, use the environment variable or default to relative path
  if (import.meta.env.PROD) {
    return import.meta.env.VITE_API_URL || '';
  }

  // In development, use environment variable or fallback to localhost
  return import.meta.env.VITE_API_URL || 'http://localhost:8000';
};

export const API_BASE_URL = getApiUrl();

// API endpoints
export const API_ENDPOINTS = {
  GENERATE_DESCRIPTION: `./api/generate-description`,
  GET_PRODUCTS: `./api/products`,
  GET_PRODUCT: (id: string) => `./api/products/${id}`,
  UPDATE_PRODUCT: (id: string) => `./api/products/${id}`,
  DELETE_PRODUCT: (id: string) => `./api/products/${id}`,
  HEALTH: `./health`,
  INFO: `./api/info`,
} as const; 