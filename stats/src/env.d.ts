declare namespace Cloudflare {
  interface Env {
    /** Set in .dev.vars only. Skips the Access check for localhost requests. */
    AUTH_DISABLED?: string;
    /** Resend's API key, a secret (`wrangler secret put RESEND_API_KEY`), for the Dunder Club's newsletter. */
    RESEND_API_KEY?: string;
  }
}
