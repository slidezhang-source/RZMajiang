/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MAHJONG_AGENT_PLAYERS?: string;
  readonly VITE_MAHJONG_AGENT_STRATEGY?: string;
  readonly VITE_MAHJONG_AGENT_STRATEGIES?: string;
  readonly VITE_MAHJONG_DECISION_MODE?: string;
  readonly VITE_MAHJONG_ALGORITHM_RULESET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
