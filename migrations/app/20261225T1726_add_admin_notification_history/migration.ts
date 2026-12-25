#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/64295f35fea303bf39d8c6800e323059e655749ba33f40807322e9c5e6aa8e4e/contract';
import endContract from '../../snapshots/64295f35fea303bf39d8c6800e323059e655749ba33f40807322e9c5e6aa8e4e/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c8d31c4e345289dfb9514e714f809d664d7be1ae3419325e621a072a124e5874/contract';
import startContract from '../../snapshots/c8d31c4e345289dfb9514e714f809d664d7be1ae3419325e621a072a124e5874/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addNativeEnumValue({
        schema: 'public',
        typeName: 'AuditAction',
        value: 'ADMIN_NOTIFICATION_SEND',
      }),
      this.addColumn({
        schema: 'public',
        table: 'AccountAppeal',
        column: col('warningShownAt', 'timestamp(3)', {
          codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('googleSub', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'User',
        index: 'User_googleSub_key',
        columns: ['googleSub'],
        extras: { unique: true },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
