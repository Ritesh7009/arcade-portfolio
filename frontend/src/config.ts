import { apiBase } from './apiBase';

/**
 * Site configuration.
 *
 * Public contact details rendered in the Final Boss / Contact section.
 * Personal phone numbers are intentionally excluded from public code.
 */
export const CONTACT = {
  email: '7009allthings@gmail.com',
  linkedin: 'https://www.linkedin.com/in/riteshkumarchoubey/',
  github: 'https://github.com/Ritesh7009',
} as const;

/**
 * Base URL for API calls. Empty string = same origin (used by Vite dev proxy
 * and Docker nginx). Set VITE_API_URL at build time for cross-origin deploys
 * such as Vercel + Render/Railway (e.g. https://api.ritesh.dev).
 */
export const API_BASE: string = apiBase(import.meta.env.VITE_API_URL, false, import.meta.env.PROD);
