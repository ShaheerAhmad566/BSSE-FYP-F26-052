import { Column, Entity, Generated, PrimaryColumn } from "typeorm";

@Entity("themes")
export class Theme {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "text", default: "" })
  primary!: string;

  @Column({ type: "text", default: "" })
  accent!: string;

  @Column({ type: "text", default: "" })
  background!: string;

  @Column({ type: "text", default: "" })
  surface!: string;

  @Column({ type: "text", default: "" })
  text!: string;

  @Column({ type: "int", default: 16 })
  radius!: number;

  @Column({ type: "text", default: "Poppins" })
  font!: string;

  @Column({ type: "boolean", default: false })
  dark!: boolean;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
