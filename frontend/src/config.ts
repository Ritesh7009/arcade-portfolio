/**
 * Site configuration.
 *
 * Contact details rendered in the Final Boss section and footer.
 */
export const CONTACT = {
  email: '7009allthings@gmail.com',
  phone: '+91 9464835265',
  linkedin: 'https://www.linkedin.com/in/riteshkumarchoubey/',
  github: 'https://github.com/Ritesh7009',
} as const;

/**
 * Base URL for API calls. Empty string = same origin, which is what you
 * want in development (Vite proxies /api to the backend) and behind the
 * Docker nginx setup. If you deploy the frontend and backend on
 * different domains, set VITE_API_URL at build time, e.g.
 *   VITE_API_URL=https://your-api.example.com npm run build
 */
export const API_BASE: string = import.meta.env.VITE_API_URL ?? '';
