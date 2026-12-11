import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DataSource, MoreThanOrEqual } from "typeorm";
import { MenuItem, Order, Restaurant, Setting } from "../../entities";

type Msg = { role: "user" | "assistant"; content: string };

@Injectable()
export class AiService {
  private logger = new Logger("AI");
  constructor(private ds: DataSource, private config: ConfigService) {}

  // API key: pehle .env, phir admin panel ki Settings → API Keys
  private async apiKey(): Promise<string> {
    const env = this.config.get<string>("ANTHROPIC_API_KEY") || this.config.get<string>("OPENAI_API_KEY");
    if (env) return env;
    const s = await this.ds.getRepository(Setting).findOne({ where: { key: "settings" } });
    return String((s?.value as Record<string, unknown> | undefined)?.openaiKey ?? "");
  }

  private async llm(system: string, messages: Msg[]): Promise<string | null> {
    const key = await this.apiKey();
    if (!key) return null;
    try {
      if (key.startsWith("sk-ant-")) {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({ model: this.config.get("AI_MODEL") || "claude-sonnet-5-5", max_tokens: 700, system, messages }),
        });
        const j = (await res.json()) as { content?: { text?: string }[]; error?: { message: string } };
        if (!res.ok) throw new Error(j.error?.message ?? res.statusText);
        return j.content?.map((c) => c.text ?? "").join("") ?? null;
      }
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
        body: JSON.stringify({ model: this.config.get("AI_MODEL") || "gpt-4o-mini", messages: [{ role: "system", content: system }, ...messages] }),
      });
      const j = (await res.json()) as { choices?: { message: { content: string } }[]; error?: { message: string } };
      if (!res.ok) throw new Error(j.error?.message ?? res.statusText);
      return j.choices?.[0]?.message.content ?? null;
    } catch (e) {
      this.logger.warn(`LLM call fail: ${(e as Error).message} — using offline answer`);
      return null;
    }
  }

  /** Restaurant ke pichle 30 din ke numbers */
  private async stats(restaurantId: string) {
    const r = await this.ds.getRepository(Restaurant).findOne({ where: { id: restaurantId } });
    if (!r) throw new NotFoundException("Restaurant not found");
    const since = new Date(Date.now() - 30 * 86400000);
    const orders = (await this.ds.getRepository(Order).find({ where: { restaurantId, createdAt: MoreThanOrEqual(since) } })).filter((o) => o.status !== "cancelled");
    const items = await this.ds.getRepository(MenuItem).find({ where: { restaurantId } });
    const revenue = orders.reduce((s, o) => s + o.total, 0);
    const hours = new Map<number, number>();
    orders.forEach((o) => hours.set(new Date(o.createdAt).getHours(), (hours.get(new Date(o.createdAt).getHours()) ?? 0) + 1));
    const peak = [...hours.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const types = new Map<string, number>();
    orders.forEach((o) => types.set(o.type, (types.get(o.type) ?? 0) + 1));
    return {
      restaurant: r.name, cuisine: r.cuisine, city: r.city, orders: orders.length, revenue, avgOrder: orders.length ? Math.round(revenue / orders.length) : 0,
      peakHour: peak, orderTypes: Object.fromEntries(types), menuItems: items.length,
      unavailable: items.filter((i) => !i.available).map((i) => i.name), popular: items.filter((i) => i.popular).map((i) => i.name),
    };
  }

  /** AI Business Advisor — owner ke sawal ka jawab, restaurant ke data ke saath */
  async advisor(restaurantId: string, question: string) {
    const s = await this.stats(restaurantId);
    const system = `You are the DineFlow AI Business Advisor. Give the restaurant owner short, practical advice in English. Rely only on the data provided.\nData (last 30 days): ${JSON.stringify(s)}`;
    const answer = await this.llm(system, [{ role: "user", content: question }]);
    return { answer: answer ?? this.offlineAdvice(s), stats: s, source: answer ? "llm" : "rules" };
  }

  private offlineAdvice(s: Awaited<ReturnType<AiService["stats"]>>): string {
    const tips: string[] = [];
    tips.push(`In the last 30 days: ${s.orders} orders and Rs ${Math.round(s.revenue).toLocaleString()} in revenue. Average order Rs ${s.avgOrder}.`);
    if (s.peakHour !== undefined) tips.push(`The busiest time is around ${s.peakHour}:00 — schedule extra staff then and finish kitchen prep in advance.`);
    if (s.avgOrder < 1500) tips.push("The average order value is low — try combo deals or an 'add a drink' upsell.");
    if (s.unavailable.length) tips.push(`These items are out of stock: ${s.unavailable.join(", ")} — restock soon or sales will drop.`);
    if ((s.orderTypes["delivery"] ?? 0) < s.orders * 0.15) tips.push("Delivery orders are low — run a free drink or discount code for delivery.");
    if (s.popular.length) tips.push(`Show popular items (${s.popular.join(", ")}) at the top of the menu with a 'Chef Special' tag.`);
    return tips.join("\n• ").replace(/^/, "• ");
  }

  /** AI Voice Agent ki baat-cheet (text) — customer wait kar raha ho to */
  async chat(message: string, history: Msg[] = [], restaurantId?: string) {
    const ai = await this.ds.getRepository(Setting).findOne({ where: { key: "ai" } });
    const cfg = (ai?.value ?? {}) as { personality?: string; questions?: string[]; voiceLanguage?: string };
    const r = restaurantId ? await this.ds.getRepository(Restaurant).findOne({ where: { id: restaurantId } }) : null;
    const system = `You are the friendly AI voice agent of ${r?.name ?? "the restaurant"}. The customer is waiting for their food. Personality: ${cfg.personality ?? "friendly"}. Language: ${cfg.voiceLanguage ?? "Urdu + English"}. Reply in 1-2 short sentences, then ask one question. Question ideas: ${(cfg.questions ?? []).join(" | ")}`;
    const reply = await this.llm(system, [...history.slice(-10), { role: "user", content: message }]);
    if (reply) return { reply, source: "llm" };
    const qs = cfg.questions?.length ? cfg.questions : ["What are your hobbies?"];
    const canned = ["Wow, awesome! 😄", "That's great!", "Nice! Your order will be here shortly.", "That's interesting!"];
    return { reply: `${canned[history.length % canned.length]} ${qs[(history.length / 2 + 1) % qs.length | 0]}`, source: "rules" };
  }
}
