import type { Source } from './types.ts';

// Official APIs that need the owner's own registration before they can be wired; shown so nothing looks "checked".
export const pendingSources: Source = {
  id: 'pending',
  category: 'trademark',
  async run(name) {
    return [
      { source: 'USPTO', category: 'trademark', target: name, status: 'skipped', hits: [], note: 'needs USPTO_API_KEY (free, account.uspto.gov/api-manager); adapter wired once the key exists' },
      { source: 'CEIDG', category: 'company', target: name, status: 'skipped', hits: [], note: 'needs CEIDG_API_TOKEN (free, applied for on biznes.gov.pl); adapter wired once the token exists' },
    ];
  },
};
