import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("discounts")
export class Discount {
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

  @Column({ type: "text", default: "" })
  code!: string;

  @Column({ type: "text", default: "percent" })
  type!: string;

  @Column({ type: "double precision", default: 0 })
  value!: number;

  @Column({ type: "double precision", default: 0 })
  minOrder!: number;

  @Column({ type: "text", default: "All items" })
  appliesTo!: string;

  @Column({ type: "text", default: "" })
  startDate!: string;

  @Column({ type: "text", default: "" })
  endDate!: string;

  @Column({ type: "boolean", default: true })
  active!: boolean;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
