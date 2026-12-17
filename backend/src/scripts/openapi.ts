import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildApp } from '../app';
import { AppDataSource } from '../data-source';

/** Writes openapi.json without starting the server or connecting to the database. */
async function main() {
  const app = await buildApp(AppDataSource);
  await app.ready();
  const out = resolve(__dirname, '../../openapi.json');
  writeFileSync(out, JSON.stringify(app.swagger(), null, 2) + '\n');
  await app.close();
  console.log(`Wrote ${out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
