import { Column, Entity, Generated, PrimaryColumn } from "typeorm";

@Entity("plans")
export class Plan {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "double precision", default: 0 })
  price!: number;

  @Column({ type: "text", default: "monthly" })
  period!: string;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  features!: string[];

  @Column({ type: "int", default: 10 })
  maxTables!: number;

  @Column({ type: "int", default: 5 })
  maxStaff!: number;

  @Column({ type: "boolean", default: false })
  popular!: boolean;

  @Column({ type: "boolean", default: true })
  active!: boolean;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
