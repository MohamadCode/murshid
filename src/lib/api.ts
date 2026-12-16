import { NextResponse } from "next/server";
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}
/** Wrap a route handler so thrown Responses (auth) and errors become JSON. */
export function handle<T extends any[]>(fn: (...args: T) => Promise<Response>) {
  return async (...args: T): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      if (e instanceof Response) return e;
      console.error(e);
      return NextResponse.json({ error: (e as Error).message || "server error" }, { status: 500 });
    }
  };
}
