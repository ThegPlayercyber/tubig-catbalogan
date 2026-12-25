// Natural A-Z alphabetical sort & typo-tolerant multi-word fuzzy barangay search

function stripBarangayPrefix(name = '') {
  return name.replace(/^brgy\.?\s*/i, '').trim();
}

function isOrderedSubsequence(needle, haystack) {
  let i = 0;
  let j = 0;
  while (i < needle.length && j < haystack.length) {
    if (needle[i] === haystack[j]) i += 1;
    j += 1;
  }
  return needle.length > 0 && i === needle.length;
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j += 1) prev[j] = curr[j];
  }
  return prev[b.length];
}

function compareBarangaysAlpha(a, b) {
  const nameCmp = (a.barangay || '').localeCompare(b.barangay || '', undefined, {
    numeric: true,
    sensitivity: 'base',
  });
  if (nameCmp !== 0) return nameCmp;
  return (a.purok || '').localeCompare(b.purok || '', undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

export function sortBarangaysAlphabetically(items = []) {
  return [...items].sort(compareBarangaysAlpha);
}

function normalizeToken(tok) {
  // Allow shorthand like "p6" -> "6" when checking purok numbers, while keeping original
  const m = tok.match(/^p(\d+)$/i);
  return m ? m[1] : tok;
}

function scoreToken(rawTok, barangayLower, strippedLower, words, extraText) {
  const tok = rawTok.toLowerCase();
  const numTok = normalizeToken(tok);
  let best = 0;

  if (barangayLower.startsWith(tok) || strippedLower.startsWith(tok)) {
    best = Math.max(best, 120);
  }
  if (words.some((w) => w.startsWith(tok) || (numTok !== tok && w === numTok))) {
    best = Math.max(best, 70);
  }
  if (barangayLower.includes(tok) || strippedLower.includes(tok)) {
    best = Math.max(best, 45);
  } else if (extraText.includes(tok)) {
    best = Math.max(best, 42);
  } else if (numTok !== tok && extraText.includes(`purok ${numTok}`)) {
    best = Math.max(best, 60);
  }

  if (best === 0 && tok.length >= 2 && isOrderedSubsequence(tok, strippedLower)) {
    best = Math.max(best, 24);
  }

  if (best === 0 && tok.length >= 3) {
    for (const w of words) {
      if (w.length < 3) continue;
      const d = levenshtein(tok, w.slice(0, Math.max(tok.length, w.length)));
      if (d <= 2) {
        best = Math.max(best, 30 - d * 10);
      }
    }
  }

  return best;
}

export function searchAndRankBarangays(items = [], rawQuery = '') {
  const trimmed = rawQuery.trim();
  if (!trimmed) {
    return {
      results: sortBarangaysAlphabetically(items),
      isQuery: false,
      isNearestFallback: false,
    };
  }

  const tokens = trimmed.toLowerCase().split(/\s+/).filter(Boolean);
  const fullQuery = trimmed.toLowerCase();

  const scored = items
    .map((item) => {
      const barangayLower = (item.barangay || '').toLowerCase();
      const strippedLower = stripBarangayPrefix(item.barangay || '').toLowerCase();
      const extraText = [
        item.purok,
        item.dropOff,
        item.eta?.en,
        item.eta?.war,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const words = `${strippedLower} ${extraText}`
        .split(/[^a-z0-9]+/i)
        .filter(Boolean);

      let score = 0;
      let matchedTokens = 0;

      if (strippedLower.startsWith(fullQuery) || barangayLower.startsWith(fullQuery)) {
        score += 120;
      }

      for (const tok of tokens) {
        const s = scoreToken(tok, barangayLower, strippedLower, words, extraText);
        if (s > 0) {
          matchedTokens += 1;
          score += s;
        }
      }

      if (matchedTokens === 0) return null;

      return {
        item,
        score: matchedTokens * 80 + score,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return compareBarangaysAlpha(a.item, b.item);
    });

  if (scored.length > 0) {
    return {
      results: scored.map((entry) => entry.item),
      isQuery: true,
      isNearestFallback: false,
    };
  }

  // Fallback for heavy typos: return up to 3 closest barangay names (distance <= 3)
  const fallback = items
    .map((item) => {
      const strippedLower = stripBarangayPrefix(item.barangay || '').toLowerCase();
      const words = strippedLower.split(/[^a-z0-9]+/i).filter(Boolean);
      let minDist = levenshtein(fullQuery, strippedLower);
      for (const w of words) {
        minDist = Math.min(minDist, levenshtein(fullQuery, w));
      }
      return { item, minDist };
    })
    .filter((entry) => entry.minDist <= 3)
    .sort((a, b) => {
      if (a.minDist !== b.minDist) return a.minDist - b.minDist;
      return compareBarangaysAlpha(a.item, b.item);
    })
    .slice(0, 3)
    .map((entry) => entry.item);

  return {
    results: fallback,
    isQuery: true,
    isNearestFallback: true,
  };
}
