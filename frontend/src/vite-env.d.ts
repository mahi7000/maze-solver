/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the FastAPI backend, including the /api/v1 prefix. */
  readonly VITE_API_BASE_URL?: string;
  /** Set to "false" to call the real backend instead of the built-in mock API. */
  readonly VITE_USE_MOCK_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
