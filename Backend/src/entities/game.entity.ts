import { Column, Entity, Generated, PrimaryColumn } from "typeorm";

@Entity("games")
export class Game {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "text", default: "offline" })
  type!: string;

  @Column({ type: "double precision", default: 0 })
  price!: number;

  @Column({ type: "text", default: "2" })
  players!: string;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ type: "boolean", default: true })
  active!: boolean;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  restaurants!: string[];

  @Column({ type: "int", default: 0 })
  plays!: number;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
