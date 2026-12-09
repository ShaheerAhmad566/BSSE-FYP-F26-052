import { Column, Entity, Generated, Index, PrimaryColumn } from "typeorm";

@Entity("announcements")
export class Announcement {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  title!: string;

  @Column({ type: "text", default: "" })
  message!: string;

  @Column({ type: "text", default: "All restaurants" })
  audience!: string;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  restaurants!: string[];

  @Column({ type: "text", default: "In-app" })
  channel!: string;

  @Column({ type: "text", default: "draft" })
  status!: string;

  @Column({ type: "text", default: "" })
  scheduledAt!: string;

  @Index()
  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
