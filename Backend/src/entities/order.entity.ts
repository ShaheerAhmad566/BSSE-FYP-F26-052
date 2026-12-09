import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("orders")
export class Order {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  number!: string;

  @Index()
  @Column({ type: "text" })
  restaurantId!: string;

  @ManyToOne(() => Restaurant, { onDelete: "CASCADE" })
  @JoinColumn({ name: "restaurantId" })
  restaurant?: Restaurant;

  @Column({ type: "text", default: "—" })
  table!: string;

  @Column({ type: "text", default: "dine-in" })
  type!: string;

  @Column({ type: "text", default: "" })
  customer!: string;

  @Column({ type: "int", default: 1 })
  items!: number;

  @Column({ type: "double precision", default: 0 })
  total!: number;

  @Column({ type: "text", default: "pending" })
  status!: string;

  @Column({ type: "text", default: "unpaid" })
  payment!: string;

  @Index()
  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  @Column({ type: "text", default: "" })
  seating!: string;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
