// Domain availability over RDAP, the registries' public successor to WHOIS: no account, no key.
// rdap.org redirects each query to the registry that runs the TLD.

export type DomainStatus = 'available' | 'taken' | 'unknown';
type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const LABEL = '[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?';
const DOMAIN = new RegExp(`^${LABEL}(?:\\.${LABEL})+$`, 'i');
const TIMEOUT_MS = 10_000;

export async function checkDomain(domain: string, fetchImpl: Fetch = fetch): Promise<DomainStatus> {
  if (!DOMAIN.test(domain)) throw new Error(`invalid domain: ${domain}`);
  try {
    const res = await fetchImpl(`https://rdap.org/domain/${domain}`, {
      // rdap.org answers 403 to Node's default User-Agent; a generic one identifies the tool, not the user.
      headers: { accept: 'application/rdap+json', 'user-agent': 'brand-check/0.1' },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status === 404) return 'available';
    if (res.ok) return 'taken';
    return 'unknown'; // 429 rate limit, 5xx: say so instead of guessing
  } catch {
    return 'unknown';
  }
}
