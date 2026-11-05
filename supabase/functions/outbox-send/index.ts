/**
 * outbox-send: verschickt offene Mails aus dem Postausgang.
 * Aufruf alle 5 Minuten durch pg_cron (public.trigger_outbox_send) mit dem
 * gemeinsamen Geheimnis OUTBOX_SECRET. Kein Login-Token nötig (verify_jwt = false).
 */
import { env } from '../_shared/env.ts'
import { fail, handle, json } from '../_shared/http.ts'
import { deliverOutbox } from '../_shared/outbox.ts'

handle(async (req) => {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!env.outboxSecret || token !== env.outboxSecret) return fail('unauthorized', 401)
  return json(await deliverOutbox({ limit: 100 }))
})
