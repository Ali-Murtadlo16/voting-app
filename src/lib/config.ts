export const APP_NAME =
  process.env.NEXT_PUBLIC_APP_NAME ?? "BrandVote OSPEK";

export const JWT_EXPIRES_IN = "12h";

export const PING_INTERVAL_MS   = 30_000;
export const ONLINE_TIMEOUT_S   = 90;

export const LOGO_MAX_BYTES     = 1 * 1024 * 1024;
export const LOGO_TARGET_BYTES  = 300 * 1024;
export const LOGO_MIN_PX        = 600;

export const PDF_MAX_BYTES      = 5 * 1024 * 1024;

export const CSV_MAX_BYTES      = 2 * 1024 * 1024;
export const CSV_MAX_ROWS       = 5_000;

export const KANDIDAT_MIN       = 3;
export const SUARA_MIN          = 1;
export const SUARA_MAX          = 5;
export const BATAS_PENGAJUAN_MIN = 1;
export const BATAS_PENGAJUAN_MAX = 3;

export const POLL_SA_MS         = 5_000;
export const POLL_QUICKCOUNT_MS = 15_000;
