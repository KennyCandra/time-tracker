/**
 * Runs (or reverts) TypeORM migrations.
 *   npm run migration:run
 *   npm run migration:revert
 */
import 'reflect-metadata';
import { AppDataSource } from './data-source';

async function main() {
  const revert = process.argv.includes('--revert');
  await AppDataSource.initialize();
  try {
    if (revert) {
      await AppDataSource.undoLastMigration({ transaction: 'all' });
      console.log('Reverted last migration.');
    } else {
      const ran = await AppDataSource.runMigrations({ transaction: 'all' });
      console.log(ran.length ? `Applied: ${ran.map((m) => m.name).join(', ')}` : 'Database is up to date.');
    }
  } finally {
    await AppDataSource.destroy();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
