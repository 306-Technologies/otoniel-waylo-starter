import * as migration_20261022_060620_initial from './20261022_060620_initial';

export const migrations = [
  {
    up: migration_20261022_060620_initial.up,
    down: migration_20261022_060620_initial.down,
    name: '20261022_060620_initial'
  },
];
