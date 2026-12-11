import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

// AI ne jo activity detect ki — sirf "indication for review", saboot nahi (SRS CV-03)
@Entity("camera_incidents")
export class CameraIncident {
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Index()
  @Column({ type: "text" })
  restaurantId!: string;

  @ManyToOne(() => Restaurant, { onDelete: "CASCADE" })
  @JoinColumn({ name: "restaurantId" })
  restaurant?: Restaurant;

  @Column({ type: "text" })
  cameraId!: string;

  @Column({ type: "text", default: "" })
  cameraName!: string;

  // aggression | hand_raise | fall
  @Column({ type: "text" })
  type!: string;

  // low | medium | high
  @Column({ type: "text", default: "medium" })
  severity!: string;

  @Column({ type: "double precision", default: 0 })
  score!: number;

  @Column({ type: "int", default: 0 })
  people!: number;

  @Column({ type: "text", default: "" })
  trackIds!: string;

  @Column({ type: "text", default: "" })
  summary!: string;

  @Index()
  @Column({ type: "timestamptz" })
  startedAt!: Date;

  @Column({ type: "double precision", default: 0 })
  durationSec!: number;

  @Column({ type: "text", default: "" })
  clipFile!: string;

  @Column({ type: "text", default: "" })
  snapshotFile!: string;

  // needs-review | confirmed | dismissed
  @Index()
  @Column({ type: "text", default: "needs-review" })
  status!: string;

  @Column({ type: "text", default: "" })
  reviewNote!: string;

  @Column({ type: "text", default: "" })
  reviewedBy!: string;

  @Column({ type: "timestamptz", nullable: true })
  reviewedAt!: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt!: Date;
}
