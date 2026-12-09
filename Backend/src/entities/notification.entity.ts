import { Column, Entity, Generated, Index, PrimaryColumn } from "typeorm";

@Entity("notifications")
export class Notification {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  title!: string;

  @Column({ type: "text", default: "" })
  message!: string;

  @Column({ type: "text", default: "info" })
  type!: string;

  @Column({ type: "boolean", default: false })
  read!: boolean;

  @Index()
  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  @Column({ type: "text", default: "" })
  link!: string;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
