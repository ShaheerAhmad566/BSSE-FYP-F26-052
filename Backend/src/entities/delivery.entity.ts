import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("deliveries")
export class Delivery {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  orderNumber!: string;

  @Index()
  @Column({ type: "text" })
  restaurantId!: string;

  @ManyToOne(() => Restaurant, { onDelete: "CASCADE" })
  @JoinColumn({ name: "restaurantId" })
  restaurant?: Restaurant;

  @Column({ type: "text", default: "" })
  riderId!: string;

  @Column({ type: "text", default: "" })
  customer!: string;

  @Column({ type: "text", default: "" })
  address!: string;

  @Column({ type: "text", default: "assigned" })
  status!: string;

  @Column({ type: "int", default: 25 })
  eta!: number;

  @Column({ type: "double precision", default: 0 })
  amount!: number;

  @Index()
  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
