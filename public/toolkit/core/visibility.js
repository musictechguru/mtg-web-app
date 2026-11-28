// Draft tasks only show on a local development host, or with drafts=1 in the URL. Pure.

export function canShowDrafts({ hostname = '', search = '' } = {}) {
  const host = hostname.toLowerCase();
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1' || host.endsWith('.localhost')) return true;
  return new URLSearchParams(search).get('drafts') === '1';
}

export function visibleTasks(tasks, loc) {
  const drafts = canShowDrafts(loc);
  return tasks.filter(t => t.status === 'live' || (drafts && t.status === 'draft'));
}
