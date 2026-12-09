import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("staff")
export class Staff {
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
  email!: string;

  @Column({ type: "text", default: "" })
  phone!: string;

  @Column({ type: "text", default: "cashier" })
  role!: string;

  @Column({ type: "boolean", default: true })
  active!: boolean;

  @Column({ type: "text", default: "" })
  pin!: string;

  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  joinedAt!: Date;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
