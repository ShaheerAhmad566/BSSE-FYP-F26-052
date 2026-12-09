import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, WebSocketServer } from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";

// Socket.io — live updates:
//  - "db:changed"      admin panels ko (data badla, refresh karein)
//  - "order:new"       kitchen / waiter screens ko (room: restaurant:<id>)
//  - "order:updated"   order ka status badla
@WebSocketGateway({ cors: { origin: "*" } })
export class RealtimeGateway {
  @WebSocketServer() server!: Server;

  @SubscribeMessage("join")
  join(@ConnectedSocket() socket: Socket, @MessageBody() body: { restaurantId?: string; admin?: boolean }) {
    if (body?.restaurantId) void socket.join(`restaurant:${body.restaurantId}`);
    if (body?.admin) void socket.join("admin");
    return { ok: true };
  }

  emitAll(event: string, data: unknown) {
    this.server?.emit(event, data);
  }

  emitRestaurant(restaurantId: string, event: string, data: unknown) {
    this.server?.to(`restaurant:${restaurantId}`).emit(event, data);
    this.server?.to("admin").emit(event, data);
  }
}
