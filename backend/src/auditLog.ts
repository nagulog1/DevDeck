/**
 * One structured line in the server log for account actions worth being able to look back on (Render keeps
 * the logs). Only ids, never names, emails or contents.
 */
export function audit(actorUserId: number, action: string, details: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ audit: action, actor: actorUserId, ...details, at: new Date().toISOString() }));
}
