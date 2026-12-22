declare namespace Cloudflare {
  interface Env {
    DATABASE_URL?: string;
    MIGRATION_KEY?: string;
    ADMIN_VERIFIER?: string;
    BUCKET?: R2Bucket;
  }
}
