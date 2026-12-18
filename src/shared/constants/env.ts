export const env = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL,
  GOOGLE_API_KEY: import.meta.env.VITE_APP_GOOGLE_API_KEY,
  FRONTEND_URL: import.meta.env.VITE_APP_FRONTEND_URL,
  GOOGLE_OAUTH_CLIENT_KEY: import.meta.env.VITE_APP_GOOGLE_OAUTH_CLIENT_KEY,
  ENCRYPTION_KEY: import.meta.env.VITE_APP_ENCRYPTION_KEY,
  ENCRYPTION_IV: import.meta.env.VITE_APP_ENCRYPTION_IV,
  /** Rabbar WhatsApp assistant. Staging +15556198424, production 2349168878787. */
  WHATSAPP_BOT_NUMBER: import.meta.env.VITE_WHATSAPP_BOT_NUMBER as
    | string
    | undefined,
  /**
   * Meta Pixel ID, the same one as rabbar.africa. Loaded only after the
   * visitor accepts cookies. Unset: no Pixel.
   */
  META_PIXEL_ID: import.meta.env.VITE_META_PIXEL_ID as string | undefined,
  /**
   * PostHog project key (it can only send, so it's safe in the browser).
   * Unset: no analytics and no recordings. See src/lib/analytics.
   */
  POSTHOG_KEY: import.meta.env.VITE_POSTHOG_KEY as string | undefined,
  /** Must match the PostHog project's region: EU unless set. */
  POSTHOG_HOST: (import.meta.env.VITE_POSTHOG_HOST ||
    "https://eu.i.posthog.com") as string,
};
