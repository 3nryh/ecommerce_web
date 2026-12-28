import { auditLogs } from '../db/schema';
import { db } from '../db/client';

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type AuditEntry = {
  actorUserId: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson?: unknown;
  afterJson?: unknown;
  meta?: unknown;
};

export async function logAudit(tx: Tx | typeof db, entry: AuditEntry) {
  await tx.insert(auditLogs).values({
    actorUserId: entry.actorUserId,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    beforeJson: entry.beforeJson ?? null,
    afterJson: entry.afterJson ?? null,
    meta: entry.meta ?? null,
  });
}