import { normalize } from './names/similarity.ts';
import { distinctivePart } from './trademarks/assess.ts';

export interface ManualCheck {
  label: string;
  url: string;
}

// Sources without an API, or whose terms forbid automated queries: brand-check only builds the links.
export function manualChecks(name: string): ManualCheck[] {
  const term = encodeURIComponent(distinctivePart(name));
  const handle = normalize(name);
  return [
    { label: 'Google', url: `https://www.google.com/search?q=${encodeURIComponent(`"${distinctivePart(name)}" software`)}` },
    { label: 'Google Play', url: `https://play.google.com/store/search?q=${term}&c=apps` },
    { label: 'Chrome Web Store', url: `https://chromewebstore.google.com/search/${term}` },
    { label: 'Product Hunt', url: `https://www.producthunt.com/search?q=${term}` },
    { label: 'X', url: `https://x.com/${handle}` },
    { label: 'Instagram', url: `https://www.instagram.com/${handle}/` },
    { label: 'LinkedIn', url: `https://www.linkedin.com/company/${handle}` },
    { label: 'KRS', url: 'https://wyszukiwarka-krs.ms.gov.pl/' },
    { label: 'CEIDG', url: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx' },
    { label: 'EUIPO eSearch', url: 'https://euipo.europa.eu/eSearch/' },
    { label: 'WIPO Global Brand Database', url: 'https://branddb.wipo.int/' },
    { label: 'USPTO Trademark Search', url: 'https://tmsearch.uspto.gov/' },
  ];
}
