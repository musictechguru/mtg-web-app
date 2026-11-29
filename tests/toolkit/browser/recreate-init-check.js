// Recreate start-up check. Run in the toolkit page on the dev server (built-in browser
// javascript_tool), like engine-check.js. Reload the page afterwards: it changes the Effects modes.
await (async () => {
  const t = Date.now();
  const { initRecreate } = await import(`/toolkit/recreate.js?t=${t}`);
  const { default: plugins } = await import(`/toolkit/plugins/index.js?t=${t}`);
  const { default: tasks } = await import(`/toolkit/tasks/index.js?t=${t}`);
  const seg = document.querySelector('.seg.mode[data-for="fx"]');
  const state = () => ({
    recButtonShown: !seg.querySelector('[data-m="rec"]').hidden,
    selected: seg.querySelector('.on').dataset.m,
    trainerShown: !document.getElementById('fxTrain').hidden,
    recreateShown: !document.getElementById('fxRec').hidden,
  });
  const report = {};

  // (a) No task a visitor can see (like the live site today): stay on Trainer, no Recreate button.
  initRecreate(document.getElementById('fxRec'), window.MTGToolkit, {
    tasks, plugins, location: { hostname: 'musictechguru.com', port: '', search: '' },
  });
  report.a = state();
  report.a.pass = !report.a.recButtonShown && report.a.selected === 'train' && report.a.trainerShown && !report.a.recreateShown;

  // (b) A task the visitor can see: Recreate appears and is selected.
  initRecreate(document.getElementById('fxRec'), window.MTGToolkit, {
    tasks, plugins, location: { hostname: 'localhost', port: '5173', search: '' },
  });
  report.b = state();
  report.b.pass = report.b.recButtonShown && report.b.selected === 'rec' && report.b.recreateShown && !report.b.trainerShown;

  report.pass = report.a.pass && report.b.pass;
  return JSON.stringify(report);
})();
