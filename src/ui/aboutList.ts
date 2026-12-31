import { createElement } from './dom';

export interface Link {
  text: string;
  url: string;
}

/** Creates a list of subjects, each with its description. */
export function createDescriptions(
  rows: [subject: string, content: (Node | string)[]][],
): HTMLElement {
  const list = createElement('dl', 'about-list');
  for (const [subject, content] of rows) {
    const row = createElement('div', 'about-row');
    const description = createElement('dd', 'about-description');
    description.append(...content);
    row.append(createElement('dt', 'about-subject', subject), description);
    list.append(row);
  }
  return list;
}

/** Creates a link to another site, which opens beside this one. */
export function createLink({ text, url }: Link): HTMLAnchorElement {
  const link = createElement('a', 'about-link', text);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

/** Creates a link that writes to an e-mail address, which it shows. */
export function createEmailLink(address: string): HTMLAnchorElement {
  const link = createElement('a', 'about-link', address);
  link.href = `mailto:${address}`;
  return link;
}
