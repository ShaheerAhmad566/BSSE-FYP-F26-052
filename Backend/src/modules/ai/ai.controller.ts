import { Body, Controller, Post } from "@nestjs/common";
import { AiService } from "./ai.service";
import { AdvisorDto, ChatDto } from "./ai.dto";
import { Public } from "../../common/public.decorator";

@Controller("ai")
export class AiController {
  constructor(private ai: AiService) {}

  /** POST /api/ai/advisor — { restaurantId, question } */
  @Post("advisor")
  advisor(@Body() dto: AdvisorDto) {
    return this.ai.advisor(dto.restaurantId, dto.question);
  }

  /** POST /api/ai/chat — { message, history?, restaurantId? } (customer voice agent) */
  @Public()
  @Post("chat")
  chat(@Body() dto: ChatDto) {
    return this.ai.chat(dto.message, dto.history ?? [], dto.restaurantId);
  }
}
