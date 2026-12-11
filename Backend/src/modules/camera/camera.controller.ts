import { BadRequestException, Body, Controller, Delete, Get, Headers, NotFoundException, Param, Patch, Post, Query, Res, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { randomBytes } from "crypto";
import * as fs from "fs";
import * as path from "path";
import type { Response } from "express";
import { Public } from "../../common/public.decorator";
import { CameraService, MEDIA_DIR } from "./camera.service";
import { CreateCameraDto, ReviewIncidentDto, UpdateCameraDto } from "./camera.dto";

const upload = FileFieldsInterceptor([{ name: "clip", maxCount: 1 }, { name: "snapshot", maxCount: 1 }], {
  storage: diskStorage({
    destination: (_req, _file, cb) => { fs.mkdirSync(MEDIA_DIR, { recursive: true }); cb(null, MEDIA_DIR); },
    // random naam — andaza laga kar koi dusri video nahi khol sakta
    filename: (_req, file, cb) => cb(null, `${Date.now().toString(36)}_${randomBytes(12).toString("hex")}${file.fieldname === "clip" ? ".mp4" : ".jpg"}`),
  }),
  limits: { fileSize: 80 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = file.fieldname === "clip" ? /video\/mp4|application\/octet-stream/.test(file.mimetype) : /image\/jpe?g|application\/octet-stream/.test(file.mimetype);
    cb(ok ? null : new BadRequestException("Invalid file type"), ok);
  },
});

@Controller("camera")
export class CameraController {
  constructor(private svc: CameraService) {}

  // ---------- Edge Agent (key se) ----------
  @Public() @Get("agent/config")
  agentConfig(@Headers("x-agent-key") key?: string) { return this.svc.agentConfig(key); }

  @Public() @Post("agent/heartbeat")
  heartbeat(@Headers("x-agent-key") key: string | undefined, @Body() body: Record<string, never>) { return this.svc.heartbeat(key, body); }

  @Public() @Post("agent/incidents") @UseInterceptors(upload)
  addIncident(@Headers("x-agent-key") key: string | undefined, @Body() body: Record<string, string>,
    @UploadedFiles() files: { clip?: Express.Multer.File[]; snapshot?: Express.Multer.File[] }) {
    return this.svc.addIncident(key, body, files ?? {}).catch((e) => {
      // ghalat request pe upload hui files mita do
      for (const f of [...(files?.clip ?? []), ...(files?.snapshot ?? [])]) fs.rm(f.path, () => undefined);
      throw e;
    });
  }

  // ---------- mobile camera page ----------
  @Public() @Get("mobile/:cameraId")
  mobile(@Param("cameraId") id: string, @Query("t") t: string) { return this.svc.verifyMobile(id, t); }

  // ---------- recorded clips / snapshots ----------
  @Public() @Get("media/:file")
  media(@Param("file") file: string, @Res() res: Response) {
    if (!/^[a-z0-9]+_[a-f0-9]{24}\.(mp4|jpg)$/.test(file)) throw new NotFoundException();
    const p = path.join(MEDIA_DIR, file);
    if (!fs.existsSync(p)) throw new NotFoundException("Recording not available (it may have been deleted after the retention period)");
    res.setHeader("Cache-Control", "private, max-age=3600");
    return res.sendFile(p); // Range requests support — video seek chalta hai
  }

  // ---------- admin panel ----------
  @Get(":restaurantId/cameras")
  list(@Param("restaurantId") rid: string) { return this.svc.list(rid); }

  @Post(":restaurantId/cameras")
  create(@Param("restaurantId") rid: string, @Body() dto: CreateCameraDto) { return this.svc.create(rid, dto); }

  @Patch("cameras/:id")
  update(@Param("id") id: string, @Body() dto: UpdateCameraDto) { return this.svc.update(id, dto); }

  @Delete("cameras/:id")
  remove(@Param("id") id: string) { return this.svc.remove(id); }

  @Get("cameras/:id/pair")
  pair(@Param("id") id: string) { return this.svc.pairInfo(id); }

  @Get(":restaurantId/incidents")
  incidents(@Param("restaurantId") rid: string, @Query("status") status?: string, @Query("limit") limit?: string) {
    return this.svc.incidents(rid, status, Number(limit) || 100);
  }

  @Patch("incidents/:id/review")
  review(@Param("id") id: string, @Body() dto: ReviewIncidentDto) { return this.svc.review(id, dto); }

  @Post(":restaurantId/agent-key")
  agentKey(@Param("restaurantId") rid: string) { return this.svc.createAgentKey(rid); }
}
