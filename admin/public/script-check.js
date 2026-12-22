/**
 * Says so when the page's script did not load. The page would otherwise show
 * "Loading…" for good. Loaded before that script, and not an inline script:
 * the content security policy forbids those.
 */
addEventListener(
  'error',
  (event) => {
    if (!(event.target instanceof HTMLScriptElement)) return;
    const say = () => {
      const notice = document.createElement('p');
      notice.className = 'problem';
      notice.setAttribute('role', 'alert');
      notice.textContent =
        'The script of this page did not load, so nothing here can be changed. The console may just have been rebuilt, or your sign-in may have ended. Reload the page without its cache: Option+Command+R in Safari, Shift+Command+R or Ctrl+Shift+R in other browsers.';
      document.querySelector('main').prepend(notice);
      for (const body of document.querySelectorAll('[data-body]')) body.textContent = 'Not loaded.';
    };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', say);
    else say();
  },
  true,
);
