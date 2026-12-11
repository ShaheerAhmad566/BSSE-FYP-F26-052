import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { DataSource } from "typeorm";
import * as bcrypt from "bcryptjs";
import { Staff, TeamMember } from "../../entities";
import type { AuthUser } from "../../common/jwt-auth.guard";

@Injectable()
export class AuthService {
  constructor(private ds: DataSource, private jwt: JwtService) {}

  /** DineFlow team (super admin, admin, support ...) — email + password */
  async teamLogin(email: string, password: string) {
    const m = await this.ds.getRepository(TeamMember).createQueryBuilder("t").addSelect("t.passwordHash").where("LOWER(t.email) = LOWER(:email)", { email }).getOne();
    if (!m || !m.active || !m.passwordHash || !(await bcrypt.compare(password, m.passwordHash))) throw new UnauthorizedException("Incorrect email or password");
    await this.ds.getRepository(TeamMember).update({ id: m.id }, { lastActive: new Date() });
    const user: AuthUser = { sub: m.id, name: m.name, role: m.role, type: "team" };
    return { token: this.jwt.sign(user), user };
  }

  /** Restaurant staff (cashier, kitchen, waiter, rider) — restaurant + 4 digit PIN */
  async staffLogin(restaurantId: string, pin: string) {
    const s = await this.ds.getRepository(Staff).findOne({ where: { restaurantId, pin, active: true } });
    if (!s) throw new UnauthorizedException("Incorrect PIN");
    const user: AuthUser = { sub: s.id, name: s.name, role: s.role, type: "staff", restaurantId };
    return { token: this.jwt.sign(user), user };
  }

  async changePassword(id: string, current: string, next: string) {
    const repo = this.ds.getRepository(TeamMember);
    const m = await repo.createQueryBuilder("t").addSelect("t.passwordHash").where("t.id = :id", { id }).getOne();
    if (!m || (m.passwordHash && !(await bcrypt.compare(current, m.passwordHash)))) throw new UnauthorizedException("Current password is incorrect");
    await repo.update({ id }, { passwordHash: await bcrypt.hash(next, 10) });
    return { ok: true };
  }
}
