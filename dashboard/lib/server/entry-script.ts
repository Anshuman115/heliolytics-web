export const STORAGE_KEY = 'heliolytics.server';

/**
 * Runs in the head, before anything is drawn: a signed-in browser skips the first
 * screen and the form, and a signed-out one never sees the dashboard. What counts
 * as signed in must match `session.ts`, or a page redirects away for good.
 */
export const ENTRY_SCRIPT = `(function () {
  var signedIn = false;
  try {
    var saved = JSON.parse(localStorage.getItem('${STORAGE_KEY}'));
    signedIn = !!new URL(saved.url) && typeof saved.serverId === 'string' && typeof saved.token === 'string';
  } catch (error) {}
  var path = location.pathname;
  if (signedIn ? path === '/' || path === '/connect/' : path === '/dashboard/') {
    document.documentElement.hidden = true;
    location.replace(signedIn ? '/dashboard/' : '/');
  }
})();`;
