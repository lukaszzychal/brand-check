import type { Source } from './types.ts';

// Official APIs that need the owner's own registration before they can be wired; shown so nothing looks "checked".
export const pendingSources: Source = {
  id: 'pending',
  category: 'trademark',
  async run(name) {
    return [
      // TSDR, the USPTO trademark API, looks marks up by serial number only; there is no public search by name.
      { source: 'USPTO', category: 'trademark', target: name, status: 'skipped', hits: [], note: 'no search-by-name API, check by hand (link below)' },
      { source: 'CEIDG', category: 'company', target: name, status: 'skipped', hits: [], note: 'needs CEIDG_API_TOKEN (free, applied for on biznes.gov.pl); adapter wired once the token exists' },
    ];
  },
};
