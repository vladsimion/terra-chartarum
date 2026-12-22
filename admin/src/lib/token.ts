/**
 * The editor's token, kept in this browser only (D5). GitHub does not let a
 * web page read a token's expiry date, so the editor enters it when pasting.
 */
export interface StoredToken {
  token: string;
  /** `YYYY-MM-DD`. */
  expires: string;
}

const KEY = 'terra-chartarum-console:token';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function readToken(store: Store = localStorage): StoredToken | null {
  try {
    const value = JSON.parse(store.getItem(KEY) ?? 'null');
    return typeof value?.token === 'string' && typeof value?.expires === 'string' ? value : null;
  } catch {
    return null;
  }
}

export const saveToken = (value: StoredToken, store: Store = localStorage) =>
  store.setItem(KEY, JSON.stringify(value));

export const forgetToken = (store: Store = localStorage) => store.removeItem(KEY);

/** The editor's kind of token: a classic one would reach every repository of theirs. */
export const isFineGrained = (token: string) => /^github_pat_\w+$/.test(token);

/**
 * A contributor has no other kind: GitHub does not let a fine-grained token
 * reach a repository its owner only collaborates on (D47).
 */
export const isClassic = (token: string) => /^ghp_\w+$/.test(token);

export interface Expiry {
  text: string;
  /** Expired, or within two weeks of it. */
  warn: boolean;
}

export function expiry(expires: string, today: string): Expiry {
  const days = Math.round((Date.parse(expires) - Date.parse(today)) / 86_400_000);
  if (days < 0) return { text: `The token expired on ${expires}.`, warn: true };
  const left = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
  return { text: `The token expires ${left} (${expires}).`, warn: days <= 14 };
}
