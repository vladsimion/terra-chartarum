/**
 * Carta Rubra method comparison (KAN-355).
 *
 * One census table of 1910, coloured by four rules. The numbers are compiled by
 * `scripts/dacia/carta_rubra.py`, so a component can draw them but cannot change
 * them. No position inside a county exists in this data, and none may be drawn.
 */
import data from '../data/dacia/generated/carta-rubra-methods.json';

export type CartaRubraLanguage = 'romanian' | 'hungarian' | 'german' | 'other';
export type CartaRubraMethodId =
  'plurality_fill' | 'proportional_fill' | 'condensed_density' | 'town_circles';

export type CartaRubraMethod = (typeof data.methods)[number] & { id: CartaRubraMethodId };

export const getCartaRubraPackage = () => data;

export function getCartaRubraMethod(id: CartaRubraMethodId): CartaRubraMethod {
  const method = data.methods.find((entry) => entry.id === id);
  if (!method) throw new Error(`Unknown Carta Rubra method: ${id}`);
  return method as CartaRubraMethod;
}

/** How far a method's share of ink is from the share of people, in percentage points. */
export function distortion(id: CartaRubraMethodId, language: CartaRubraLanguage): number {
  const ink = getCartaRubraMethod(id).inkShares[language];
  return Math.round((ink - data.censusShares[language]) * 10) / 10;
}
