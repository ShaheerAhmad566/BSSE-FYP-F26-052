import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("reservations")
export class Reservation {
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
  customer!: string;

  @Column({ type: "text", default: "" })
  phone!: string;

  @Column({ type: "int", default: 2 })
  guests!: number;

  @Column({ type: "text", default: "" })
  date!: string;

  @Column({ type: "text", default: "" })
  time!: string;

  @Column({ type: "text", default: "" })
  table!: string;

  @Column({ type: "text", default: "pending" })
  status!: string;

  @Column({ type: "text", default: "" })
  notes!: string;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
