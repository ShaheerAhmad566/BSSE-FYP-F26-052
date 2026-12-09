import { Body, Controller, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { OrdersService } from "./orders.service";
import { OrderPaymentDto, OrderStatusDto, PlaceOrderDto } from "./orders.dto";
import { Public } from "../../common/public.decorator";

@Controller("orders")
export class OrdersController {
  constructor(private orders: OrdersService) {}

  /** POST /api/orders/place — customer QR app se naya order */
  @Public()
  @Post("place")
  place(@Body() dto: PlaceOrderDto) {
    return this.orders.place(dto);
  }

  /** GET /api/orders/live?restaurantId= — kitchen display */
  @Get("live")
  live(@Query("restaurantId") restaurantId?: string) {
    return this.orders.live(restaurantId);
  }

  /** PATCH /api/orders/:id/status — accept → preparing → ready → served */
  @Patch(":id/status")
  status(@Param("id") id: string, @Body() dto: OrderStatusDto) {
    return this.orders.setField(id, { status: dto.status });
  }

  /** PATCH /api/orders/:id/payment — cashier payment mark kare */
  @Patch(":id/payment")
  payment(@Param("id") id: string, @Body() dto: OrderPaymentDto) {
    return this.orders.setField(id, { payment: dto.payment });
  }
}
