type Kid = Node | string | null | false | undefined;
interface Props { class?: string; text?: string; type?: string; label?: string; src?: string; on?: (e: MouseEvent) => void; [k: `data-${string}`]: string | undefined }

/** Builds one element. Text is always text, never markup. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, p: Props = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (p.class) e.className = p.class;
  if (p.text !== undefined) e.textContent = p.text;
  if (p.label) e.setAttribute('aria-label', p.label);
  if (tag === 'button') (e as HTMLButtonElement).type = 'button';
  if (tag === 'img') { const i = e as HTMLImageElement; i.src = p.src!; i.alt = ''; i.draggable = false; i.decoding = 'async'; i.loading = 'lazy'; }
  if (p.on) e.addEventListener('click', p.on as (e: Event) => void);
  for (const [k, v] of Object.entries(p)) if (k.startsWith('data-') && v !== undefined) e.setAttribute(k, v as string);
  for (const k of kids) if (k) e.append(k);
  return e;
}
export const art = (name: string) => `./art/${name}.webp`;
export const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export const capital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
