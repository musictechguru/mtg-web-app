// Which Recreate tasks a visitor sees. Pure.
// Drafts show only on a local development server (a loopback host with a port, such as
// localhost:5173) or with drafts=1 in the URL. The phone apps serve the page from
// https://localhost with no port, so they count as the live site.
// A task marked live that fails the checker is never shown.
import { validateTask } from './validate.js';

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);

export function canShowDrafts({ hostname = '', port = '', search = '' } = {}) {
  const host = hostname.toLowerCase();
  const loopback = LOOPBACK.has(host) || host.endsWith('.localhost');
  if (loopback && port) return true;
  return new URLSearchParams(search).get('drafts') === '1';
}

export function visibleTasks(tasks, loc, plugins) {
  const drafts = canShowDrafts(loc);
  return tasks.filter(t => {
    if (t.status === 'draft') return drafts;
    if (t.status !== 'live') return false;
    return !plugins || validateTask(t, plugins).errors.length === 0;
  });
}
