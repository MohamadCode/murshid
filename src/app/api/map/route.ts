import { apiUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { findLocations } from "@/lib/services";

export const GET = handle(async (req: Request) => {
  await apiUser();
  const query = new URL(req.url).searchParams.get("q") || "";
  return json(await findLocations(query, 10));
});
