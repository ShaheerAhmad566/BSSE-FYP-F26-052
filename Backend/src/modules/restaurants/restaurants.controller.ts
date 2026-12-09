import { Controller, Get, Param, Query } from "@nestjs/common";
import { RestaurantsService } from "./restaurants.service";
import { Public } from "../../common/public.decorator";

@Controller("restaurants")
export class RestaurantsController {
  constructor(private service: RestaurantsService) {}

  /** GET /api/restaurants/menu/:slug?table=T-01 — customer QR scan ke baad */
  @Public()
  @Get("menu/:slug")
  menu(@Param("slug") slug: string, @Query("table") table?: string) {
    return this.service.publicMenu(slug, table);
  }

  /** GET /api/restaurants/:id/summary */
  @Get(":id/summary")
  summary(@Param("id") id: string) {
    return this.service.summary(id);
  }
}
