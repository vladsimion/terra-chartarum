/**
 * An essay's workspace tabs (D43). The panels are all in the page, one after
 * another, so without this script everything is still readable. The address
 * names the open tab: `/essays/dacia/#publication`.
 */
export function mountTabs(root: HTMLElement) {
  const list = root.querySelector<HTMLElement>('[role="tablist"]')!;
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panelOf = (tab: HTMLElement) =>
    document.getElementById(tab.getAttribute('aria-controls')!)!;

  function open(tab: HTMLButtonElement) {
    for (const other of tabs) {
      const chosen = other === tab;
      other.setAttribute('aria-selected', String(chosen));
      other.tabIndex = chosen ? 0 : -1;
      panelOf(other).hidden = !chosen;
    }
  }
  const named = () => tabs.find((tab) => tab.dataset.tab === location.hash.slice(1));

  for (const [i, tab] of tabs.entries()) {
    tab.addEventListener('click', () => {
      open(tab);
      history.replaceState(null, '', `#${tab.dataset.tab}`);
    });
    tab.addEventListener('keydown', (event) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: -1 }[event.key];
      if (to === undefined) return;
      event.preventDefault();
      const next = tabs.at(to % tabs.length)!;
      next.focus();
      next.click();
    });
  }
  for (const tab of tabs) panelOf(tab).setAttribute('role', 'tabpanel');
  list.hidden = false;
  open(named() ?? tabs[0]);
  addEventListener('hashchange', () => {
    const tab = named();
    if (tab) open(tab);
  });
}
