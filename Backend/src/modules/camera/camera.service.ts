import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, OnModuleInit, UnauthorizedException } from "@nestjs/common";
import { DataSource } from "typeorm";
import { createHash, randomBytes } from "crypto";
import * as fs from "fs";
import * as path from "path";
import { Camera, CameraAgent, CameraIncident, Restaurant } from "../../entities";
import { RealtimeGateway } from "../realtime/realtime.gateway";
import { uid } from "../../common/id";
import type { CreateCameraDto, ReviewIncidentDto, UpdateCameraDto } from "./camera.dto";

export const MEDIA_DIR = path.resolve(process.env.CAMERA_MEDIA_DIR || "uploads/camera");
const hash = (k: string) => createHash("sha256").update(k).digest("hex");

@Injectable()
export class CameraService implements OnModuleInit {
  private log = new Logger("Camera");
  constructor(private ds: DataSource, private realtime: RealtimeGateway) {}

  onModuleInit() {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
    // purani recordings khud delete (retention)
    const clean = () => void this.cleanup().catch((e) => this.log.warn(`cleanup: ${e}`));
    clean();
    setInterval(clean, 60 * 60 * 1000).unref();
  }

  private cams = () => this.ds.getRepository(Camera);
  private incs = () => this.ds.getRepository(CameraIncident);
  private agents = () => this.ds.getRepository(CameraAgent);

  /** Camera module sirf tab chalega jab Super Admin ne is restaurant ke liye enable kiya ho */
  async restaurantWithFeature(restaurantId: string) {
    const r = await this.ds.getRepository(Restaurant).findOne({ where: { id: restaurantId } });
    if (!r) throw new NotFoundException("Restaurant not found");
    const features = (r as unknown as { features?: Record<string, boolean> }).features ?? {};
    if (!features.cameraMonitoring) throw new ForbiddenException("Camera Monitoring has not been enabled for this restaurant by the Super Admin");
    return r;
  }

  // ---------- cameras ----------
  async list(restaurantId: string) {
    await this.restaurantWithFeature(restaurantId);
    const [cameras, agent] = await Promise.all([
      this.cams().find({ where: { restaurantId }, order: { createdAt: "ASC" } }),
      this.agents().findOne({ where: { restaurantId } }),
    ]);
    const agentOnline = !!agent?.lastSeen && Date.now() - new Date(agent.lastSeen).getTime() < 45_000;
    return {
      cameras: cameras.map((c) => this.publicCam(c, agentOnline)),
      agent: agent ? { connected: agentOnline, lastSeen: agent.lastSeen, host: agent.host, version: agent.version, streamUrl: agent.streamUrl, keyHint: agent.keyHint } : null,
    };
  }

  private publicCam(c: Camera, agentOnline = true) {
    const fresh = !!c.lastSeen && Date.now() - new Date(c.lastSeen).getTime() < 45_000;
    return { ...c, url: maskUrl(c.url), status: c.enabled && agentOnline && fresh ? c.status : c.enabled ? "offline" : "disabled" };
  }

  async create(restaurantId: string, dto: CreateCameraDto) {
    await this.restaurantWithFeature(restaurantId);
    if (dto.sourceType !== "mobile" && !dto.url?.trim()) throw new BadRequestException("Camera URL / source is required");
    const cam = this.cams().create({
      id: uid("cam"), restaurantId, name: dto.name.trim(), location: dto.location?.trim() ?? "", sourceType: dto.sourceType,
      url: dto.sourceType === "mobile" ? "" : dto.url!.trim(), enabled: dto.enabled ?? true,
      detections: { aggression: true, handRaise: true, fall: true, ...(dto.detections ?? {}) },
      pairToken: randomBytes(16).toString("hex"), status: "offline",
    });
    await this.cams().insert(cam as never);
    this.changed(restaurantId);
    return cam; // pairToken + full url sirf yahan (owner ko) wapas jata hai
  }

  async update(id: string, dto: UpdateCameraDto) {
    const cam = await this.cams().findOne({ where: { id } });
    if (!cam) throw new NotFoundException("Camera not found");
    await this.restaurantWithFeature(cam.restaurantId);
    const patch: Partial<Camera> = {};
    if (dto.name !== undefined) patch.name = dto.name.trim();
    if (dto.location !== undefined) patch.location = dto.location.trim();
    if (dto.sourceType !== undefined) patch.sourceType = dto.sourceType;
    // masked url (****) wapas aaye to purana hi rehne do
    if (dto.url !== undefined && !dto.url.includes("****")) patch.url = dto.url.trim();
    if (dto.enabled !== undefined) patch.enabled = dto.enabled;
    if (dto.detections !== undefined) patch.detections = { ...cam.detections, ...dto.detections };
    await this.cams().update({ id }, patch as never);
    this.changed(cam.restaurantId);
    return this.publicCam({ ...cam, ...patch } as Camera);
  }

  async remove(id: string) {
    const cam = await this.cams().findOne({ where: { id } });
    if (!cam) throw new NotFoundException("Camera not found");
    await this.cams().delete({ id });
    this.changed(cam.restaurantId);
    return { ok: true };
  }

  async pairInfo(id: string) {
    const cam = await this.cams().findOne({ where: { id } });
    if (!cam) throw new NotFoundException("Camera not found");
    await this.restaurantWithFeature(cam.restaurantId);
    if (!cam.pairToken) {
      cam.pairToken = randomBytes(16).toString("hex");
      await this.cams().update({ id }, { pairToken: cam.pairToken });
    }
    return { cameraId: cam.id, token: cam.pairToken, name: cam.name };
  }

  /** mobile page ke liye — camera + token check */
  async verifyMobile(cameraId: string, token: string) {
    const cam = await this.cams().findOne({ where: { id: cameraId } });
    if (!cam || cam.sourceType !== "mobile" || !token || cam.pairToken !== token) throw new UnauthorizedException("Camera link is invalid or expired");
    await this.restaurantWithFeature(cam.restaurantId);
    return { id: cam.id, name: cam.name, restaurantId: cam.restaurantId, enabled: cam.enabled };
  }

  // ---------- incidents ----------
  async incidents(restaurantId: string, status?: string, limit = 100) {
    await this.restaurantWithFeature(restaurantId);
    const where: Record<string, unknown> = { restaurantId };
    if (status && status !== "all") where.status = status;
    return this.incs().find({ where, order: { startedAt: "DESC" }, take: Math.min(limit, 500) });
  }

  async review(id: string, dto: ReviewIncidentDto) {
    const inc = await this.incs().findOne({ where: { id } });
    if (!inc) throw new NotFoundException("Incident not found");
    const patch = { status: dto.status, reviewNote: dto.note.trim(), reviewedBy: dto.reviewedBy?.trim() || "Owner", reviewedAt: new Date() };
    await this.incs().update({ id }, patch);
    const updated = { ...inc, ...patch };
    this.realtime.emitRestaurant(inc.restaurantId, "camera:incident-updated", updated);
    return updated;
  }

  // ---------- agent ----------
  async createAgentKey(restaurantId: string) {
    await this.restaurantWithFeature(restaurantId);
    const key = `dfa_${restaurantId}_${randomBytes(18).toString("hex")}`;
    const existing = await this.agents().findOne({ where: { restaurantId } });
    const row = { keyHash: hash(key), keyHint: `…${key.slice(-6)}` };
    if (existing) await this.agents().update({ id: existing.id }, row);
    else await this.agents().insert({ id: uid("agt"), restaurantId, ...row } as never);
    return { key, restaurantId, note: "This key is shown only once. Paste it into the agent config.json." };
  }

  async agentFromKey(key: string | undefined) {
    if (!key) throw new UnauthorizedException("Agent key missing");
    const agent = await this.agents().findOne({ where: { keyHash: hash(key) } });
    if (!agent) throw new UnauthorizedException("Invalid agent key");
    await this.restaurantWithFeature(agent.restaurantId);
    return agent;
  }

  async agentConfig(key?: string) {
    const agent = await this.agentFromKey(key);
    const cams = await this.cams().find({ where: { restaurantId: agent.restaurantId, enabled: true }, order: { createdAt: "ASC" } });
    const r = await this.ds.getRepository(Restaurant).findOne({ where: { id: agent.restaurantId } });
    return {
      restaurantId: agent.restaurantId, restaurantName: r?.name ?? "",
      cameras: cams.map((c) => ({ id: c.id, name: c.name, location: c.location, sourceType: c.sourceType, url: c.url, detections: c.detections })),
    };
  }

  async heartbeat(key: string | undefined, body: { host?: string; version?: string; streamUrl?: string; cameras?: { id: string; status: string; message?: string; fps?: number; people?: number }[] }) {
    const agent = await this.agentFromKey(key);
    const now = new Date();
    await this.agents().update({ id: agent.id }, { lastSeen: now, host: (body.host ?? "").slice(0, 120), version: (body.version ?? "").slice(0, 40), streamUrl: (body.streamUrl ?? "").slice(0, 200) });
    for (const c of body.cameras ?? []) {
      await this.cams().update({ id: c.id, restaurantId: agent.restaurantId }, {
        status: ["online", "offline", "error", "connecting"].includes(c.status) ? c.status : "error",
        statusMessage: (c.message ?? "").slice(0, 200), fps: Number(c.fps) || 0, people: Math.max(0, Math.round(Number(c.people) || 0)), lastSeen: now,
      });
    }
    this.realtime.emitRestaurant(agent.restaurantId, "camera:status", { cameras: body.cameras ?? [], at: now });
    return { ok: true, restaurantId: agent.restaurantId };
  }

  async addIncident(key: string | undefined, body: Record<string, string>, files: { clip?: Express.Multer.File[]; snapshot?: Express.Multer.File[] }) {
    const agent = await this.agentFromKey(key);
    const cam = await this.cams().findOne({ where: { id: body.cameraId, restaurantId: agent.restaurantId } });
    if (!cam) throw new BadRequestException("Camera does not belong to this restaurant");
    const type = ["aggression", "hand_raise", "fall"].includes(body.type) ? body.type : "aggression";
    const inc = this.incs().create({
      id: uid("inc"), restaurantId: agent.restaurantId, cameraId: cam.id, cameraName: cam.name, type,
      severity: ["low", "medium", "high"].includes(body.severity) ? body.severity : "medium",
      score: clamp(Number(body.score) || 0, 0, 1), people: Math.max(0, Math.round(Number(body.people) || 0)),
      trackIds: (body.trackIds ?? "").slice(0, 200), summary: (body.summary ?? "").slice(0, 500),
      startedAt: isNaN(Date.parse(body.startedAt)) ? new Date() : new Date(body.startedAt),
      durationSec: clamp(Number(body.durationSec) || 0, 0, 3600),
      clipFile: files.clip?.[0]?.filename ?? "", snapshotFile: files.snapshot?.[0]?.filename ?? "", status: "needs-review",
    });
    await this.incs().insert(inc as never);
    this.realtime.emitRestaurant(agent.restaurantId, "camera:incident", inc);
    return inc;
  }

  /** agent se aaya live preview (1 fps) panel tak */
  async preview(key: string | undefined, cameraId: string, jpeg: Buffer) {
    const agent = await this.agentFromKey(key);
    this.realtime.server?.to(`restaurant:${agent.restaurantId}`).emit("camera:preview", { cameraId, jpeg });
  }

  async cleanup() {
    const days = Number(process.env.CAMERA_RETENTION_DAYS) || 7;
    const cutoff = Date.now() - days * 86_400_000;
    for (const f of fs.readdirSync(MEDIA_DIR)) {
      const p = path.join(MEDIA_DIR, f);
      try { if (fs.statSync(p).mtimeMs < cutoff) fs.unlinkSync(p); } catch { /* ignore */ }
    }
  }

  private changed(restaurantId: string) {
    this.realtime.emitRestaurant(restaurantId, "camera:changed", { restaurantId });
  }
}

function clamp(v: number, a: number, b: number) { return Math.min(b, Math.max(a, v)); }
export function maskUrl(u: string) {
  // rtsp://user:pass@host → rtsp://user:****@host
  return u.replace(/(\/\/[^:/@]+:)([^@]+)(@)/, "$1****$3");
}
