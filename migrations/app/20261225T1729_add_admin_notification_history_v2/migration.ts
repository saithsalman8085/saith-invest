#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/64295f35fea303bf39d8c6800e323059e655749ba33f40807322e9c5e6aa8e4e/contract';
import endContract from '../../snapshots/64295f35fea303bf39d8c6800e323059e655749ba33f40807322e9c5e6aa8e4e/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/6d4787db4301ea2e66b251144f5827e2e50d6f8aa1ad608d0de3d421b8e13a0e/contract';
import startContract from '../../snapshots/6d4787db4301ea2e66b251144f5827e2e50d6f8aa1ad608d0de3d421b8e13a0e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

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
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
