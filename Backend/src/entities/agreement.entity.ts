import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("agreements")
export class Agreement {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Index()
  @Column({ type: "text" })
  restaurantId!: string;

  @ManyToOne(() => Restaurant, { onDelete: "CASCADE" })
  @JoinColumn({ name: "restaurantId" })
  restaurant?: Restaurant;

  @Column({ type: "text", default: "" })
  title!: string;

  @Column({ type: "text", default: "v1" })
  version!: string;

  @Column({ type: "text", default: "" })
  startDate!: string;

  @Column({ type: "text", default: "" })
  endDate!: string;

  @Column({ type: "text", default: "draft" })
  status!: string;

  @Column({ type: "text", default: "" })
  signedBy!: string;

  @Column({ type: "text", default: "" })
  fileName!: string;

  @Column({ type: "boolean", default: true })
  freeUse!: boolean;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
