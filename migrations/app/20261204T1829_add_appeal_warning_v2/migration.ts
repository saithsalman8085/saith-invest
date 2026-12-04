#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/d0dc5a791e103a6c33be2b0abbb0db84f47c8aa8845baa046cf206c5e47aac8a/contract';
import startContract from '../../snapshots/d0dc5a791e103a6c33be2b0abbb0db84f47c8aa8845baa046cf206c5e47aac8a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/f71399442be947417043f272a54164ba9b7e71c88e8ea1039c1a9ea6147181a1/contract';
import endContract from '../../snapshots/f71399442be947417043f272a54164ba9b7e71c88e8ea1039c1a9ea6147181a1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, lit, primaryKey } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'BonusCodeStatus',
        members: ['ACTIVE', 'INACTIVE', 'EXPIRED', 'COMPLETED'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'BonusCodeType',
        members: ['ALL_USERS', 'SINGLE_USER'],
      }),
      this.createNativeEnumType({
        schema: 'public',
        typeName: 'PlanCategory',
        members: ['NORMAL', 'PREMIUM', 'LIMITED_TIME'],
      }),
      this.createTable({
        schema: 'public',
        table: 'AdminPushSubscription',
        columns: [
          col('adminId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('auth', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
          }),
          col('endpoint', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('p256dh', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Notification',
        columns: [
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isRead', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('message', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', {
            notNull: true,
            default: lit('GENERAL'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'UserBonusClaim',
        columns: [
          col('amountUSD', 'numeric(18,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 18, scale: 2 } },
          }),
          col('bonusCodeId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('claimedAt', 'timestamp(3)', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('transactionId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'UserBonusCode',
        columns: [
          col('assignedUserId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('claimCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('code', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamp(3)', {
            notNull: true,
            default: fn('now()'),
            codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
          }),
          col('createdById', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('distributedAmount', 'numeric(18,2)', {
            notNull: true,
            default: lit('0'),
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 18, scale: 2 } },
          }),
          col('expiresAt', 'timestamp(3)', {
            codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('maxClaims', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('poolAmount', 'numeric(18,2)', {
            notNull: true,
            codecRef: { codecId: 'pg/numeric@1', typeParams: { precision: 18, scale: 2 } },
          }),
          col('status', '"BonusCodeStatus"', {
            notNull: true,
            default: lit('ACTIVE'),
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'BonusCodeStatus' } },
          }),
          col('type', '"BonusCodeType"', {
            notNull: true,
            codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'BonusCodeType' } },
          }),
          col('updatedAt', 'timestamp(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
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
        table: 'Deposit',
        column: col('screenshotUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'InvestmentPlan',
        column: col('category', '"PlanCategory"', {
          notNull: true,
          default: lit('NORMAL'),
          codecRef: { codecId: 'pg/enum@1', typeParams: { typeName: 'PlanCategory' } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'InvestmentPlan',
        column: col('expiresAt', 'timestamp(3)', {
          codecRef: { codecId: 'pg/timestamp-temporal@1', typeParams: { precision: 3 } },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('sessionVersion', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Withdrawal',
        column: col('accountNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Withdrawal',
        column: col('paymentMethod', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'WithdrawalProfile',
        column: col('accountNumber', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'WithdrawalProfile',
        column: col('paymentMethod', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.dropNotNull({ schema: 'public', table: 'Deposit', column: 'transactionId' }),
      this.setDefault({
        schema: 'public',
        table: 'InvestmentPlan',
        column: 'dailyEarning',
        defaultSql: "DEFAULT '0'",
      }),
      this.setDefault({
        schema: 'public',
        table: 'InvestmentPlan',
        column: 'depositAmount',
        defaultSql: "DEFAULT '0'",
      }),
      this.setDefault({
        schema: 'public',
        table: 'InvestmentPlan',
        column: 'profitAmount',
        defaultSql: "DEFAULT '0'",
      }),
      this.setDefault({
        schema: 'public',
        table: 'InvestmentPlan',
        column: 'totalReturn',
        defaultSql: "DEFAULT '0'",
      }),
      this.setDefault({
        schema: 'public',
        table: 'PlatformSettings',
        column: 'withdrawalFeePercent',
        defaultSql: "DEFAULT '8'",
        operationClass: 'widening',
      }),
      this.createIndex({
        schema: 'public',
        table: 'AdminPushSubscription',
        index: 'AdminPushSubscription_adminId_idx',
        columns: ['adminId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'AdminPushSubscription',
        index: 'AdminPushSubscription_endpoint_key',
        columns: ['endpoint'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Notification',
        index: 'Notification_userId_createdAt_idx',
        columns: ['userId', 'createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Notification',
        index: 'Notification_userId_isRead_idx',
        columns: ['userId', 'isRead'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusClaim',
        index: 'UserBonusClaim_bonusCodeId_userId_key',
        columns: ['bonusCodeId', 'userId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusClaim',
        index: 'UserBonusClaim_claimedAt_idx',
        columns: ['claimedAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusClaim',
        index: 'UserBonusClaim_transactionId_key',
        columns: ['transactionId'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusClaim',
        index: 'UserBonusClaim_userId_idx',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusCode',
        index: 'UserBonusCode_assignedUserId_idx',
        columns: ['assignedUserId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusCode',
        index: 'UserBonusCode_code_key',
        columns: ['code'],
        extras: { unique: true },
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusCode',
        index: 'UserBonusCode_createdAt_idx',
        columns: ['createdAt'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusCode',
        index: 'UserBonusCode_status_idx',
        columns: ['status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBonusCode',
        index: 'UserBonusCode_type_idx',
        columns: ['type'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'AdminPushSubscription',
        foreignKey: {
          name: 'AdminPushSubscription_adminId_fkey',
          columns: ['adminId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Notification',
        foreignKey: {
          name: 'Notification_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserBonusClaim',
        foreignKey: {
          name: 'UserBonusClaim_bonusCodeId_fkey',
          columns: ['bonusCodeId'],
          references: { schema: 'public', table: 'UserBonusCode', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserBonusClaim',
        foreignKey: {
          name: 'UserBonusClaim_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserBonusCode',
        foreignKey: {
          name: 'UserBonusCode_assignedUserId_fkey',
          columns: ['assignedUserId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
          onUpdate: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserBonusCode',
        foreignKey: {
          name: 'UserBonusCode_createdById_fkey',
          columns: ['createdById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'setNull',
          onUpdate: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
