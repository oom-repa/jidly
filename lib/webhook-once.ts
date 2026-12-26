import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

/**
 * Provede `send` pro danou událost jen jednou; opakované doručení nic nepošle. Když `send` selže, událost se
 * nezapíše a další pokus ji pošle znovu. Souběžné opakování čeká na řádku, dokud první pokus neskončí.
 */
export async function sendOnce<T extends Record<string, unknown>>(
  db: NodePgDatabase<T>,
  eventId: string | undefined,
  send: () => Promise<void>,
): Promise<void> {
  if (!eventId) return send();
  await db.transaction(async (tx) => {
    const { rows } = await tx.execute(sql`INSERT INTO sent_webhooks (event_id) VALUES (${eventId}) ON CONFLICT DO NOTHING RETURNING 1`);
    if (rows.length === 0) return;
    await tx.execute(sql`DELETE FROM sent_webhooks WHERE created_at < now() - interval '1 day'`);
    await send();
  });
}
