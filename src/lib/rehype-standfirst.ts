import type { Element, Root } from 'hast';
import { toHtml } from 'hast-util-to-html';
import { isStandfirst, WRITING } from './rehype-dropcap';

/**
 * Lifts a post's standfirst out of the body and into its header.
 *
 * Several posts open on one bold line under the title — a summary of the
 * post rather than its first sentence. In the body it can only follow the
 * title's metadata; it belongs between the two, as the second line of the
 * header. So the authoring format stays what it is (a bold paragraph at the
 * top of the markdown), and this hands the paragraph's *contents* to the
 * layout as `standfirst` in remarkPluginFrontmatter, dropping the bold:
 * in the header it is set apart by size and colour, not weight.
 *
 * Only a standfirst that is the first element of the post counts — a bold
 * line further down is emphasis the author put there. Runs last, after
 * rehypeRag, so the line keeps its no-break spaces.
 */

export function rehypeStandfirst() {
  return function (
    tree: Root,
    file: { path?: string; data: { astro?: { frontmatter?: Record<string, unknown> } } }
  ) {
    /* only posts have a header to lift it into */
    if (!file.path || !WRITING.test(file.path)) return;

    const index = tree.children.findIndex(child => child.type === 'element');
    if (index === -1) return;

    const first = tree.children[index] as Element;
    if (first.tagName !== 'p' || !isStandfirst(first)) return;

    const strong = first.children.find(
      (child): child is Element => child.type === 'element' && child.tagName === 'strong'
    )!;

    const frontmatter = file.data.astro?.frontmatter;
    if (!frontmatter) return;
    frontmatter.standfirst = toHtml(strong.children);
    tree.children.splice(index, 1);
  };
}
