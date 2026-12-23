import type { Element, ElementContent, Root, Text } from 'hast';

/**
 * Keeps the phrases a line must not split, and nothing else.
 *
 * The prose column changes width with the screen, so a hand-placed line break
 * is right on one screen and wrong on every other; the rag itself is left to
 * `text-wrap: pretty` in prose.css. What a browser cannot know is which words
 * belong together, so this swaps the ordinary space for a no-break space in
 * the few places where a break would read badly:
 *
 * - after "a", "an" and "the", which never end a line
 * - before a spaced dash, so a line never starts with one
 * - between a number and its unit (5 km, 12 pt)
 * - between the last two words of a paragraph, so it never ends on one word
 *
 * The markdown is never touched — the words and their order come out exactly
 * as written, only the kind of space between some of them changes. Each join
 * is held to a short run, since a long unbreakable run can't wrap and would
 * run off a narrow screen.
 */

const NBSP = ' ';

/** longest run of characters a single join may glue together */
const MAX_RUN = 20;

/** blocks whose text is set as running prose */
const BLOCKS = new Set(['p', 'li', 'blockquote', 'figcaption', 'dd']);

/** inline elements whose text is not prose, or not seen */
const SKIP = new Set(['code', 'pre', 'kbd', 'samp', 'sup', 'svg', 'math', 'script', 'style']);

const UNITS =
  'km|m|cm|mm|kg|g|h|min|s|ms|pt|px|em|kB|KB|MB|GB|TB|°C|°F|days?|hours?|minutes?|seconds?|years?|weeks?|months?';

const RULES: [RegExp, string][] = [
  /* an article and the word it introduces — only when that word is short
     enough that the pair stays a small run */
  [new RegExp(`(^|[\\s(“"'‘])(a|an|the|A|An|The) (?=[^\\s]{1,${MAX_RUN - 4}}(\\s|$))`, 'g'), `$1$2${NBSP}`],
  /* a spaced em or en dash stays at the end of the line before it */
  [/ ([—–])(?= )/g, `${NBSP}$1`],
  /* a number and the unit it counts */
  [new RegExp(`(\\d) (?=(${UNITS})\\b)`, 'g'), `$1${NBSP}`],
];

const isSkipped = (node: Element) =>
  SKIP.has(node.tagName) ||
  (Array.isArray(node.properties.className) && node.properties.className.includes('sr-only'));

/** every prose text node under a block, in document order */
function textNodes(node: Element, out: Text[] = []): Text[] {
  for (const child of node.children) {
    if (child.type === 'text') out.push(child);
    else if (child.type === 'element' && !isSkipped(child) && !BLOCKS.has(child.tagName)) {
      textNodes(child, out);
    }
  }
  return out;
}

/** join the last two words of a string, if the pair is short enough */
function joinLastTwo(value: string): string {
  const match = /(\S+) (\S+)\s*$/.exec(value);
  if (!match) return value;
  if (match[1].length + match[2].length + 1 > MAX_RUN) return value;
  /* a lone dash or symbol is not a word; leave the rule above to it */
  if (!/\w/.test(match[1])) return value;
  const at = match.index + match[1].length;
  return value.slice(0, at) + NBSP + value.slice(at + 1);
}

/** join the last two words of a block, if both sit in its final text node */
function holdLastLine(texts: Text[]) {
  const last = texts[texts.length - 1];
  if (last) last.value = joinLastTwo(last.value);
}

const applyRules = (value: string) =>
  RULES.reduce((v, [pattern, replacement]) => v.replace(pattern, replacement), value);

/**
 * The same joins for a plain string set as one block — for text written into
 * an .astro page, which never passes through the markdown pipeline.
 */
export const rag = (value: string): string => joinLastTwo(applyRules(value));

function setBlock(block: Element) {
  const texts = textNodes(block);
  for (const text of texts) {
    text.value = applyRules(text.value);
  }
  holdLastLine(texts);
}

function walk(node: Root | Element) {
  for (const child of node.children as ElementContent[]) {
    if (child.type !== 'element' || isSkipped(child)) continue;
    if (BLOCKS.has(child.tagName)) {
      /* a list item can hold paragraphs of its own: set those, not the item */
      const nested = child.children.some(c => c.type === 'element' && BLOCKS.has(c.tagName));
      if (nested) walk(child);
      else setBlock(child);
    } else {
      walk(child);
    }
  }
}

export function rehypeRag() {
  return function (tree: Root) {
    walk(tree);
  };
}
