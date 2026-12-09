import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { Restaurant } from "./restaurant.entity";

@Entity("tickets")
export class Ticket {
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

  @Column({ type: "text", default: "" })
  subject!: string;

  @Column({ type: "text", default: "Other" })
  category!: string;

  @Column({ type: "text", default: "medium" })
  priority!: string;

  @Column({ type: "text", default: "open" })
  status!: string;

  @Column({ type: "text", default: "" })
  assignee!: string;

  @Index()
  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  @Column({ type: "text", default: "" })
  message!: string;

  @Column({ type: "jsonb", default: () => "'[]'" })
  replies!: unknown[];

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
