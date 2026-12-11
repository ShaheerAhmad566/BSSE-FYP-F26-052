import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

// Restaurant ka ek camera — CCTV (RTSP), IP-camera app / HTTP stream, USB webcam ya mobile browser
@Entity("cameras")
export class Camera {
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Index()
  @Column({ type: "text" })
  restaurantId!: string;

  @ManyToOne(() => Restaurant, { onDelete: "CASCADE" })
  @JoinColumn({ name: "restaurantId" })
  restaurant?: Restaurant;

  @Column({ type: "text" })
  name!: string;

  @Column({ type: "text", default: "" })
  location!: string;

  // rtsp | http | webcam | mobile | file
  @Column({ type: "text", default: "rtsp" })
  sourceType!: string;

  // rtsp://user:pass@192.168.1.20:554/stream1 , http://192.168.1.30:8080/video , 0 (webcam) , file path
  @Column({ type: "text", default: "" })
  url!: string;

  // mobile camera ko pair karne ka secret
  @Column({ type: "text", default: "" })
  pairToken!: string;

  @Column({ type: "boolean", default: true })
  enabled!: boolean;

  // AI detections jo is camera pe chalani hain
  @Column({ type: "jsonb", default: () => `'{"aggression":true,"handRaise":true,"fall":true}'` })
  detections!: Record<string, boolean>;

  // online | offline | error
  @Column({ type: "text", default: "offline" })
  status!: string;

  @Column({ type: "text", default: "" })
  statusMessage!: string;

  @Column({ type: "double precision", default: 0 })
  fps!: number;

  @Column({ type: "int", default: 0 })
  people!: number;

  @Column({ type: "timestamptz", nullable: true })
  lastSeen!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
