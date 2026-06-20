/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_NID_API_URL?: string;
  readonly VITE_NID_PROXY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
