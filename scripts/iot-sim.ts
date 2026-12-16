/**
 * IoT simulator: behaves like ESP32 devices on campus.
 *   npm run iot:sim                       # occupancy updates every 5s
 *   npm run iot:sim -- --panic PANIC-B40  # press a panic button once
 *   npm run iot:sim -- --url https://your-app.vercel.app
 */
import "./_env";

const args = process.argv.slice(2);
const get = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const url = get("--url", "http://localhost:3000") + "/api/iot/ingest";
const key = process.env.IOT_DEVICE_KEY || "murshid-iot-demo-key";
const rooms: [string, number][] = [["OCC-B25-S1", 40], ["OCC-B25-S2", 30], ["OCC-B25-S3", 8], ["OCC-B25-S4", 8], ["OCC-B10-S1", 24], ["OCC-B40-S1", 60]];

async function send(body: unknown) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-device-key": key }, body: JSON.stringify(body) });
  return r.json();
}

(async () => {
  if (args.includes("--panic")) {
    console.log(await send({ device_id: get("--panic", "PANIC-B40"), type: "panic", value: { battery: 91 } }));
    return;
  }
  const state = Object.fromEntries(rooms.map(([id, cap]) => [id, Math.floor(cap / 3)]));
  console.log(`📡 Sending occupancy to ${url} every 5s (Ctrl+C to stop)`);
  setInterval(async () => {
    const batch = rooms.map(([id, cap]) => {
      state[id] = Math.max(0, Math.min(cap, state[id] + Math.round((Math.random() - 0.45) * cap * 0.2)));
      return { device_id: id, type: "occupancy", value: { count: state[id], capacity: cap } };
    });
    const r = await send(batch).catch((e) => ({ error: e.message }));
    console.log(new Date().toLocaleTimeString(), batch.map((b) => `${b.device_id.slice(4)}:${b.value.count}`).join(" "), r.ok ? "✓" : r);
  }, 5000);
})();
