// Contador único y consistente (Durable Object). Solo guarda contadores y
// huellas de IP; nunca fotos.
import { DurableObject } from "cloudflare:workers";
import { badCode, finish, isBlocked, reserve, type DayUsage, type Limits } from "./quota.ts";

export class Limiter extends DurableObject {
  private load() {
    return this.ctx.storage.get<DayUsage>("usage");
  }

  async reserve(ip: string, sid: string, limits: Limits) {
    const { usage, refusal } = reserve(await this.load(), ip, sid, Date.now(), limits);
    await this.ctx.storage.put("usage", usage);
    return refusal;
  }

  async finish(ip: string, sid: string, refund: boolean) {
    await this.ctx.storage.put("usage", finish(await this.load(), ip, sid, Date.now(), refund));
  }

  async isBlocked(ip: string, limits: Limits) {
    return isBlocked(await this.load(), ip, Date.now(), limits);
  }

  async badCode(ip: string, limits: Limits) {
    await this.ctx.storage.put("usage", badCode(await this.load(), ip, Date.now(), limits));
  }
}
