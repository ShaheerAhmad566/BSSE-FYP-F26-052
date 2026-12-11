import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from "typeorm";

// Restaurant PC pe chalne wala Edge Agent (AI + recording). Har restaurant ki ek key.
@Entity("camera_agents")
export class CameraAgent {
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Index({ unique: true })
  @Column({ type: "text" })
  restaurantId!: string;

  // sha256(key) — asal key sirf ek dafa dikhai jati hai
  @Column({ type: "text" })
  keyHash!: string;

  @Column({ type: "text", default: "" })
  keyHint!: string;

  @Column({ type: "text", default: "" })
  host!: string;

  @Column({ type: "text", default: "" })
  version!: string;

  // agent ka local live-stream address, e.g. http://192.168.1.10:8765
  @Column({ type: "text", default: "" })
  streamUrl!: string;

  @Column({ type: "timestamptz", nullable: true })
  lastSeen!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
