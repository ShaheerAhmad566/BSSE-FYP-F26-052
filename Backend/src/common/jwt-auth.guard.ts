import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import type { Request } from "express";
import { IS_PUBLIC } from "./public.decorator";

export interface AuthUser { sub: string; name: string; role: string; type: "team" | "staff"; restaurantId?: string }

// Global guard. AUTH_ENABLED=false (default) pe sab routes khule hain,
// kyunke admin panel mein abhi sign-in page nahi hai.
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private reflector: Reflector, private jwt: JwtService, private config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    if (ctx.getType() !== "http") return true;
    const req = ctx.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const header = req.headers.authorization ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (token) {
      try { req.user = this.jwt.verify<AuthUser>(token); } catch { /* invalid token */ }
    }
    if (this.config.get("AUTH_ENABLED") !== "true") return true;
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()]);
    if (isPublic) return true;
    if (!req.user) throw new UnauthorizedException("Login zaroori hai");
    return true;
  }
}
