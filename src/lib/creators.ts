/**
 * A `creator` is a semicolon-separated list of names, each written surname
 * first ("Adams, Gabrielle S.; Converse, Benjamin A."), which is the order a
 * shelf is sorted in and the order the library list sorts on.
 *
 * A row has room for one name, so what it shows follows the citation
 * convention rather than silently keeping the first author and dropping the
 * rest: two authors are both named, three or more become the first and the
 * others as `et al.` — which at least says out loud that there are others.
 * The item's own page has the room to name everyone, so it does.
 */
export function creatorList(creator: string): string[] {
  return creator.split(';').map(name => name.trim()).filter(Boolean);
}

export function creatorShort(creator: string): string {
  const names = creatorList(creator);
  if (names.length <= 1) return creator.trim();
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names[0]} et al.`;
}

/**
 * The same names for a sentence ("by Chris Miller"), where surname-first
 * reads as a filing card: each name turned round at its comma, joined the
 * way creatorShort joins them.
 */
export function creatorProse(creator: string): string {
  const names = creatorList(creator).map(name => {
    const [surname, given] = name.split(',').map(part => part.trim());
    return given ? `${given} ${surname}` : surname;
  });
  if (names.length <= 2) return names.join(' and ');
  return `${names[0]} et al.`;
}
