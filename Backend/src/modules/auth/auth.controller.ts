import { Body, Controller, Get, Post, Req } from "@nestjs/common";
import type { Request } from "express";
import { AuthService } from "./auth.service";
import { ChangePasswordDto, StaffLoginDto, TeamLoginDto } from "./auth.dto";
import { Public } from "../../common/public.decorator";
import type { AuthUser } from "../../common/jwt-auth.guard";

@Controller("auth")
export class AuthController {
  constructor(private auth: AuthService) {}

  /** POST /api/auth/login — { email, password } (demo password: dineflow123) */
  @Public()
  @Post("login")
  login(@Body() dto: TeamLoginDto) {
    return this.auth.teamLogin(dto.email, dto.password);
  }

  /** POST /api/auth/staff-login — { restaurantId, pin } */
  @Public()
  @Post("staff-login")
  staffLogin(@Body() dto: StaffLoginDto) {
    return this.auth.staffLogin(dto.restaurantId, dto.pin);
  }

  /** GET /api/auth/me — token wala user */
  @Get("me")
  me(@Req() req: Request & { user?: AuthUser }) {
    return { user: req.user ?? null };
  }

  /** POST /api/auth/change-password */
  @Post("change-password")
  changePassword(@Body() dto: ChangePasswordDto) {
    return this.auth.changePassword(dto.teamMemberId, dto.currentPassword, dto.newPassword);
  }
}
