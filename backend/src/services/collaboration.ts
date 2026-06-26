import type { ArtistCredit } from '../types.js';

export function getCollaborationPairs(credits: ArtistCredit[]): Array<[string, string]> {
  const uniqueMbids = [...new Set(credits.filter((c) => c.mbid !== 'unknown').map((c) => c.mbid))];
  const pairs: Array<[string, string]> = [];

  for (let i = 0; i < uniqueMbids.length; i++) {
    for (let j = i + 1; j < uniqueMbids.length; j++) {
      pairs.push([uniqueMbids[i], uniqueMbids[j]]);
    }
  }

  return pairs;
}

export function classifyCreditRole(
  credit: ArtistCredit,
  index: number,
  title: string,
): 'PERFORMED' | 'FEATURED_ON' {
  if (credit.role === 'featured' || index > 0) {
    return 'FEATURED_ON';
  }
  const featRegex = /\b(feat\.?|featuring|ft\.?|avec)\b|\s+x\s+|\s+&\s+/i;
  if (featRegex.test(title)) {
    return index === 0 ? 'PERFORMED' : 'FEATURED_ON';
  }
  return 'PERFORMED';
}
