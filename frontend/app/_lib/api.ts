// Helpers for talking to the NestJS backend
// Backend URL in frontend/.env.local: NEXT_PUBLIC_API_URL=http://localhost:4000/api
const RAW_API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api").replace(/\/$/, "");
/** When the app is opened from another device on the Wi-Fi (e.g. a phone at http://192.168.1.5:3000),
 *  "localhost" would point at that device — so use the same host the page was opened from. */
function resolveApi(raw: string) {
  if (typeof window === "undefined") return raw;
  try {
    const u = new URL(raw);
    const h = window.location.hostname;
    if ((u.hostname === "localhost" || u.hostname === "127.0.0.1") && h && h !== "localhost" && h !== "127.0.0.1") { u.hostname = h; return u.toString().replace(/\/$/, ""); }
  } catch { /* keep raw */ }
  return raw;
}
export const API_URL = resolveApi(RAW_API);

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? "GET",
      headers: options.body !== undefined ? { "content-type": "application/json" } : undefined,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Could not connect to the backend");
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message ?? res.statusText;
    throw new ApiError(res.status, msg);
  }
  return data as T;
}
