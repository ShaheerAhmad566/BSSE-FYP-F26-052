import { Column, Entity, Generated, PrimaryColumn } from "typeorm";

@Entity("menu_templates")
export class MenuTemplate {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "text", default: "" })
  cuisine!: string;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ type: "jsonb", default: () => "'[]'" })
  categories!: unknown[];

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
