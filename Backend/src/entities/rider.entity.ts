import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("riders")
export class Rider {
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
  phone!: string;

  @Column({ type: "text", default: "" })
  vehicle!: string;

  @Column({ type: "text", default: "" })
  plate!: string;

  @Column({ type: "text", default: "available" })
  status!: string;

  @Column({ type: "int", default: 0 })
  deliveries!: number;

  @Column({ type: "double precision", default: 5 })
  rating!: number;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
