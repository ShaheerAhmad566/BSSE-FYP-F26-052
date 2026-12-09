import { Column, Entity, Generated, Index, PrimaryColumn } from "typeorm";

@Entity("activity_logs")
export class ActivityLog {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  user!: string;

  @Column({ type: "text", default: "" })
  action!: string;

  @Column({ type: "text", default: "" })
  target!: string;

  @Column({ type: "text", default: "" })
  module!: string;

  @Index()
  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
