// Checks every Effects "Recreate the sound" task against its Logic plugin.
// Usage: node scripts/check-fx-tasks.mjs [tasksIndexPath]   (default public/toolkit/tasks/index.js)
// Exits 1 if any task has errors. Warnings and unverified plugin values are listed but don't fail.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateTask } from '../public/toolkit/core/validate.js';
import plugins from '../public/toolkit/plugins/index.js';

const indexPath = path.resolve(process.argv[2] || 'public/toolkit/tasks/index.js');
const { default: tasks } = await import(pathToFileURL(indexPath).href);

let failed = false;
for (const task of tasks) {
  const { errors, warnings, unverified } = validateTask(task, plugins);
  if (errors.length) {
    failed = true;
    console.log(`✗ ${task.id}: ${errors.length} errors`);
  } else {
    console.log(`✓ ${task.id}: 0 errors, ${warnings.length} warnings, ${unverified.length} unverified`);
  }
  for (const message of errors) console.log(`  ${message}`);
  for (const message of warnings) console.log(`  warning: ${message}`);
  if (unverified.length) console.log(`  unverified (confirm in Logic before going live): ${unverified.join(', ')}`);
  const provisional = (plugins[task.plugin] && plugins[task.plugin].provisional) || [];
  if (provisional.length) console.log(`  provisional (confirm in Logic before going live): ${provisional.join('; ')}`);
}

process.exit(failed ? 1 : 0);
