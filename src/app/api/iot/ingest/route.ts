import { handle, json } from "@/lib/api";
import { handleDeviceEvent } from "@/lib/iot";

// Endpoint for real devices (ESP32) or the simulator: POST JSON with header x-device-key
export const POST = handle(async (req: Request) => {
  if (req.headers.get("x-device-key") !== (process.env.IOT_DEVICE_KEY || "murshid-iot-demo-key")) return json({ error: "bad device key" }, 401);
  const body = await req.json();
  const events = Array.isArray(body) ? body : [body];
  const out = [];
  for (const e of events) out.push(await handleDeviceEvent(e));
  return json({ ok: true, results: out });
});
