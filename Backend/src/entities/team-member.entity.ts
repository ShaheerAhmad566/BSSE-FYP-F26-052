import { Column, Entity, Generated, PrimaryColumn } from "typeorm";

@Entity("team_members")
export class TeamMember {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "text", default: "" })
  email!: string;

  @Column({ type: "text", default: "" })
  phone!: string;

  @Column({ type: "text", default: "support" })
  role!: string;

  @Column({ type: "boolean", default: true })
  active!: boolean;

  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  lastActive!: Date;

  // login ke liye — API response mein kabhi nahi bheja jata
  @Column({ type: "text", default: "", select: false })
  passwordHash!: string;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
