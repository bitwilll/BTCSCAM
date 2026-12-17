import { addTracking, setOrderStatus } from "@/actions/admin-ops";
import { PRIVILEGES as PV } from "@/lib/constants";
import { json, jsonError, mobileAuth, readBody } from "@/lib/mobile";

/** Change an order: `{status, note?}` moves it on, `{carrier, number}` attaches tracking. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await mobileAuth([PV.ORDER_MANAGE]);
  if ("response" in auth) return auth.response;
  const { id } = await params;
  const body = await readBody(request);

  if (typeof body.status === "string") {
    const r = await setOrderStatus(id, body.status, typeof body.note === "string" ? body.note : undefined);
    if (!r.ok) return jsonError(r.error ?? "Could not update the order.", 400);
  }
  if (typeof body.carrier === "string" || typeof body.number === "string") {
    const r = await addTracking(id, String(body.carrier ?? ""), String(body.number ?? ""));
    if (!r.ok) return jsonError(r.error ?? "Could not save tracking.", 400);
  }
  return json({ ok: true });
}
