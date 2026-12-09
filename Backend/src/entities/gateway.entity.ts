import { Column, Entity, Generated, PrimaryColumn } from "typeorm";

@Entity("gateways")
export class Gateway {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "text", default: "Card" })
  type!: string;

  @Column({ type: "boolean", default: false })
  enabled!: boolean;

  @Column({ type: "text", default: "test" })
  mode!: string;

  @Column({ type: "text", default: "" })
  merchantId!: string;

  @Column({ type: "text", default: "" })
  apiKey!: string;

  @Column({ type: "double precision", default: 0 })
  commission!: number;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
