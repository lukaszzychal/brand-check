import type { TrademarkRegistry } from './registry.ts';

// TMview Search API on the EUIPO API Portal (dev.euipo.europa.eu): EUIPO plus the EU national offices, UPRP included.
// Credentials: a free EUIPO account, an app registered on the portal (sandbox first), client-credentials OAuth.
// The adapter is wired once the portal docs are read with real credentials; until then the CLI says so plainly
// instead of reporting "no conflicts".

export interface RegistrySetup {
  registry?: TrademarkRegistry;
  reason?: string;
}

export function registryFromEnv(env: Record<string, string | undefined>): RegistrySetup {
  if (!env.EUIPO_CLIENT_ID || !env.EUIPO_CLIENT_SECRET) {
    return { reason: 'set EUIPO_CLIENT_ID and EUIPO_CLIENT_SECRET in .env (free app on dev.euipo.europa.eu)' };
  }
  return { reason: 'TMview adapter not wired yet: endpoints get mapped against the API Portal docs' };
}
