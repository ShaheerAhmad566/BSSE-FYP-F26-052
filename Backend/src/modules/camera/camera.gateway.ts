import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway } from "@nestjs/websockets";
import type { Socket } from "socket.io";
import { CameraService } from "./camera.service";

// Socket events:
//  agent:join    {key}                      — Edge Agent apni restaurant room join karta hai
//  agent:preview {cameraId, jpeg}           — agent ka 1 fps preview → admin panel ("camera:preview")
//  mobile:join   {cameraId, token}          — phone browser camera
//  mobile:frame  {jpeg}                     — phone ka frame → agent ("cam:frame")
@WebSocketGateway({ cors: { origin: "*" }, maxHttpBufferSize: 4e6 })
export class CameraGateway {
  constructor(private svc: CameraService) {}

  @SubscribeMessage("agent:join")
  async agentJoin(@ConnectedSocket() s: Socket, @MessageBody() body: { key?: string }) {
    try {
      const agent = await this.svc.agentFromKey(body?.key);
      s.data.agentRestaurant = agent.restaurantId;
      await s.join(`agent:${agent.restaurantId}`);
      return { ok: true, restaurantId: agent.restaurantId };
    } catch (e) { return { ok: false, error: (e as Error).message }; }
  }

  @SubscribeMessage("agent:preview")
  agentPreview(@ConnectedSocket() s: Socket, @MessageBody() body: { cameraId?: string; jpeg?: Buffer }) {
    const rid = s.data.agentRestaurant as string | undefined;
    if (!rid || !body?.cameraId || !body.jpeg) return;
    s.to(`restaurant:${rid}`).emit("camera:preview", { cameraId: body.cameraId, jpeg: body.jpeg, at: Date.now() });
  }

  @SubscribeMessage("mobile:join")
  async mobileJoin(@ConnectedSocket() s: Socket, @MessageBody() body: { cameraId?: string; token?: string }) {
    try {
      const cam = await this.svc.verifyMobile(body?.cameraId ?? "", body?.token ?? "");
      s.data.mobileCam = cam.id; s.data.mobileRestaurant = cam.restaurantId;
      const agents = await s.nsp.in(`agent:${cam.restaurantId}`).fetchSockets();
      return { ok: true, name: cam.name, agentOnline: agents.length > 0 };
    } catch (e) { return { ok: false, error: (e as Error).message }; }
  }

  @SubscribeMessage("mobile:frame")
  mobileFrame(@ConnectedSocket() s: Socket, @MessageBody() body: { jpeg?: Buffer }) {
    const cam = s.data.mobileCam as string | undefined;
    if (!cam || !body?.jpeg) return;
    s.to(`agent:${s.data.mobileRestaurant}`).emit("cam:frame", { cameraId: cam, jpeg: body.jpeg, at: Date.now() });
  }
}
