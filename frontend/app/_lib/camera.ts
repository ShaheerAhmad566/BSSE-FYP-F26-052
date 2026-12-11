// Camera Monitoring (AI) — backend API + realtime helpers
import { io, type Socket } from "socket.io-client";
import { API_URL, api } from "./api";

export type SourceType = "rtsp" | "http" | "webcam" | "mobile" | "file";
export interface Camera {
  id: string; restaurantId: string; name: string; location: string; sourceType: SourceType; url: string; pairToken?: string;
  enabled: boolean; detections: Record<string, boolean>; status: string; statusMessage: string; fps: number; people: number; lastSeen: string | null;
}
export interface AgentInfo { connected: boolean; lastSeen: string | null; host: string; version: string; streamUrl: string; keyHint: string }
export interface Incident {
  id: string; restaurantId: string; cameraId: string; cameraName: string; type: "aggression" | "hand_raise" | "fall"; severity: string; score: number;
  people: number; trackIds: string; summary: string; startedAt: string; durationSec: number; clipFile: string; snapshotFile: string;
  status: "needs-review" | "confirmed" | "dismissed"; reviewNote: string; reviewedBy: string; reviewedAt: string | null;
}

export const SOURCE_LABEL: Record<SourceType, string> = {
  rtsp: "CCTV / IP camera (RTSP)", http: "IP camera app / HTTP stream", webcam: "USB webcam (agent PC)", mobile: "Mobile phone (browser)", file: "Video file (demo)",
};
export const INCIDENT_LABEL: Record<Incident["type"], string> = {
  aggression: "Aggressive movement / fight", hand_raise: "Customer raised a hand to call staff", fall: "Person fell",
};
export const DETECTIONS = [
  { key: "aggression", label: "Aggression / fight", desc: "Fast arm and leg movement, pushing or punching between people close together" },
  { key: "handRaise", label: "Hand raised to call staff", desc: "Customer is calling the waiter" },
  { key: "fall", label: "Fall", desc: "Someone suddenly falls to the ground" },
];

export const media = (file: string) => (file ? `${API_URL}/camera/media/${file}` : "");
export const SOCKET_URL = API_URL.replace(/\/api$/, "");

export const cameraApi = {
  list: (rid: string) => api<{ cameras: Camera[]; agent: AgentInfo | null }>(`/camera/${rid}/cameras`),
  create: (rid: string, body: Partial<Camera>) => api<Camera>(`/camera/${rid}/cameras`, { method: "POST", body }),
  update: (id: string, body: Partial<Camera>) => api<Camera>(`/camera/cameras/${id}`, { method: "PATCH", body }),
  remove: (id: string) => api(`/camera/cameras/${id}`, { method: "DELETE" }),
  pair: (id: string) => api<{ cameraId: string; token: string; name: string }>(`/camera/cameras/${id}/pair`),
  incidents: (rid: string, status = "all") => api<Incident[]>(`/camera/${rid}/incidents?status=${status}&limit=200`),
  review: (id: string, body: { status: string; note: string; reviewedBy?: string }) => api<Incident>(`/camera/incidents/${id}/review`, { method: "PATCH", body }),
  agentKey: (rid: string) => api<{ key: string; restaurantId: string }>(`/camera/${rid}/agent-key`, { method: "POST" }),
  mobile: (id: string, t: string) => api<{ id: string; name: string; restaurantId: string; enabled: boolean }>(`/camera/mobile/${id}?t=${encodeURIComponent(t)}`),
};

export function cameraSocket(): Socket {
  return io(SOCKET_URL, { transports: ["websocket"], reconnection: true, reconnectionDelay: 1500 });
}
