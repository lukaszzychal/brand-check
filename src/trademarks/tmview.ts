import { normalize } from '../names/similarity.ts';
import { USER_AGENT, array, field, text } from '../sources/http.ts';
import type { Fetch } from '../sources/types.ts';
import type { TrademarkRecord, TrademarkRegistry, TrademarkStatus } from './registry.ts';

// TMview Search 1.0.0 on the EUIPO API Portal (dev.euipo.europa.eu/product/tmview-search_100): EUIPO plus the EU
// national offices, UPRP included. OAuth 2 client credentials (scope "uid") plus the X-IBM-Client-Id header.
// Limits: about 600 searches and 2,000 detail requests a day per account.
const TOKEN_URL = 'https://euipo.europa.eu/cas-server-webapp/oidc/accessToken';
const SEARCH_URL = 'https://api.euipo.europa.eu/tmview-search/trademarks';
const PAGE_SIZE = 50; // the API maximum: one page per spelling is plenty for a pre-screen
const TOKEN_MARGIN_MS = 60_000;
const TIMEOUT_MS = 15_000;
const FIELD = 'wordMarkSpecification.verbalElement';

export class TrademarkSearchError extends Error {}

export interface RegistrySetup {
  registry?: TrademarkRegistry;
  reason?: string;
}

const STATUS: Record<string, TrademarkStatus> = { FILED: 'filed', REGISTERED: 'registered', ENDED: 'withdrawn', EXPIRED: 'expired' };

// RSQL double-quoted value: backslash and quote are the only characters that need escaping.
const quoted = (s: string): string => `"${s.replace(/[\\"]/g, '\\$&')}"`;

/** Similar-sounding or -spelled marks (=fuzzy=) or marks containing the name (==*name*). */
export function rsqlQuery(term: string): string {
  const parts = [`${FIELD}=fuzzy=${quoted(term)}`];
  const plain = normalize(term); // letters and digits only: safe unquoted inside wildcards
  if (plain) parts.push(`${FIELD}==*${plain}*`);
  return parts.join(',');
}

function toRecord(item: unknown): TrademarkRecord | undefined {
  const name = text(field(field(item, 'wordMarkSpecification'), 'verbalElement'));
  const id = text(field(item, 'st13'));
  if (!name || !id) return undefined; // purely figurative marks have no words to compare
  const applicant = array(field(item, 'applicants'))[0];
  return {
    id,
    name,
    office: text(field(item, 'registrationOffice')) ?? '?',
    status: STATUS[text(field(item, 'status')) ?? ''] ?? 'other',
    classes: array(field(item, 'niceClasses')).filter((c): c is number => typeof c === 'number'),
    owner: text(field(applicant, 'name')) ?? text(field(applicant, 'organizationName')),
    url: `https://www.tmdn.org/tmview/#/tmview/detail/${encodeURIComponent(id)}`,
  };
}

class TmviewRegistry implements TrademarkRegistry {
  private token: { value: string; until: number } | undefined;

  constructor(private readonly clientId: string, private readonly secret: string, private readonly fetchImpl: Fetch) {}

  private async accessToken(): Promise<string> {
    if (this.token && Date.now() < this.token.until) return this.token.value;
    const res = await this.fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: {
        'user-agent': USER_AGENT,
        'content-type': 'application/x-www-form-urlencoded',
        authorization: `Basic ${Buffer.from(`${this.clientId}:${this.secret}`).toString('base64')}`,
      },
      body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'uid' }).toString(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 400 || res.status === 401) throw new TrademarkSearchError('EUIPO credentials rejected: check EUIPO_CLIENT_ID and EUIPO_CLIENT_SECRET in .env');
    const body: unknown = await res.json().catch(() => null);
    const value = text(field(body, 'access_token'));
    if (!res.ok || !value) throw new TrademarkSearchError(`EUIPO token request failed (HTTP ${res.status})`);
    const seconds = Number(field(body, 'expires_in')) || 300;
    this.token = { value, until: Date.now() + seconds * 1000 - TOKEN_MARGIN_MS };
    return value;
  }

  async search(term: string): Promise<TrademarkRecord[]> {
    const url = `${SEARCH_URL}?query=${encodeURIComponent(rsqlQuery(term))}&size=${PAGE_SIZE}`;
    const res = await this.fetchImpl(url, {
      headers: { 'user-agent': USER_AGENT, accept: 'application/json', authorization: `Bearer ${await this.accessToken()}`, 'X-IBM-Client-Id': this.clientId },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body: unknown = await res.json().catch(() => null);
    if (res.status === 403 && /not registered to plan/i.test(String(field(body, 'detail')))) {
      throw new TrademarkSearchError('your EUIPO app is not subscribed: subscribe it to TMview Search on dev.euipo.europa.eu');
    }
    if (res.status === 429) throw new TrademarkSearchError('TMview daily limit reached (about 600 searches): try again tomorrow');
    if (!res.ok) throw new TrademarkSearchError(`TMview search failed (HTTP ${res.status})`);
    return array(field(body, 'trademarks')).map(toRecord).filter((r): r is TrademarkRecord => r !== undefined);
  }
}

export function registryFromEnv(env: Record<string, string | undefined>, fetchImpl: Fetch = fetch): RegistrySetup {
  const id = env.EUIPO_CLIENT_ID;
  const secret = env.EUIPO_CLIENT_SECRET;
  if (!id || !secret) return { reason: 'set EUIPO_CLIENT_ID and EUIPO_CLIENT_SECRET in .env (free app on dev.euipo.europa.eu)' };
  return { registry: new TmviewRegistry(id, secret, fetchImpl) };
}
