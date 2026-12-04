#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/c8d31c4e345289dfb9514e714f809d664d7be1ae3419325e621a072a124e5874/contract';
import startContract from '../../snapshots/c8d31c4e345289dfb9514e714f809d664d7be1ae3419325e621a072a124e5874/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f71399442be947417043f272a54164ba9b7e71c88e8ea1039c1a9ea6147181a1/contract';
import endContract from '../../snapshots/f71399442be947417043f272a54164ba9b7e71c88e8ea1039c1a9ea6147181a1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'AccountAppeal',
        column: col('warningShownAt', 'timestamp(3)', {
          codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
