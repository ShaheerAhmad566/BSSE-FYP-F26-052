import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("stock_items")
export class StockItem {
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
  name!: string;

  @Column({ type: "text", default: "kg" })
  unit!: string;

  @Column({ type: "double precision", default: 0 })
  quantity!: number;

  @Column({ type: "double precision", default: 0 })
  minLevel!: number;

  @Column({ type: "double precision", default: 0 })
  costPerUnit!: number;

  @Column({ type: "text", default: "" })
  expiry!: string;

  @Column({ type: "text", default: "" })
  supplier!: string;

  @Column({ type: "double precision", default: 0 })
  wasted!: number;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
