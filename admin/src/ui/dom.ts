/** Small DOM helpers. Text always goes in as text, never as markup. */
type Child = Node | string | null | undefined | false;
type Props = Record<string, string | boolean | EventListener | undefined>;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === 'function') element.addEventListener(name, value);
    else if (value === true) element.setAttribute(name, '');
    else if (typeof value === 'string') element.setAttribute(name, value);
  }
  element.append(...children.filter((child): child is Node | string => Boolean(child)));
  return element;
}

export const link = (href: string, text: string) => h('a', { href }, text);

export const field = (label: string, control: HTMLElement) =>
  h('label', { class: 'field' }, h('span', {}, label), control);

export const button = (label: string, onClick: () => void, primary = false) =>
  h(
    'button',
    { type: 'button', class: primary ? 'button primary' : 'button', click: onClick },
    label,
  );

export const input = (type: string, name: string, value = '') =>
  h('input', { type, name, value, autocomplete: 'off' });

export const textarea = (name: string) => h('textarea', { name, rows: '3' });

export function select(name: string, options: { value: string; label: string }[], value: string) {
  const element = h(
    'select',
    { name },
    ...options.map((option) => h('option', { value: option.value }, option.label)),
  );
  element.value = value;
  return element;
}

export const tick = (name: string, value: string, label: string, checked = false) =>
  h(
    'label',
    { class: 'tick' },
    h('input', { type: 'checkbox', name, value, checked }),
    h('span', {}, label),
  );

export const ticked = (root: ParentNode, name: string) =>
  [...root.querySelectorAll<HTMLInputElement>(`input[name="${name}"]:checked`)].map(
    (box) => box.value,
  );

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const problems = (items: string[]) =>
  h('ul', { class: 'problem', role: 'alert' }, ...items.map((item) => h('li', {}, item)));

/** Today where the site is built: Cloudflare and GitHub both run on UTC. */
export const today = () => new Date().toISOString().slice(0, 10);

export const needToken = (what: string) =>
  h(
    'p',
    { class: 'muted' },
    `${what} needs a GitHub token. `,
    link('/settings/', 'Add it in Settings'),
    '.',
  );
