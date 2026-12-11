import { Column, Entity, Generated, Index, PrimaryColumn } from "typeorm";

@Entity("restaurants")
export class Restaurant {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "text", default: "" })
  slug!: string;

  @Column({ type: "text", default: "" })
  tagline!: string;

  @Column({ type: "text", default: "" })
  owner!: string;

  @Column({ type: "text", default: "" })
  email!: string;

  @Column({ type: "text", default: "" })
  phone!: string;

  @Column({ type: "text", default: "" })
  city!: string;

  @Column({ type: "text", default: "" })
  address!: string;

  @Column({ type: "text", default: "" })
  cuisine!: string;

  @Column({ type: "text", default: "onboarding" })
  status!: string;

  @Column({ type: "text", default: "" })
  planId!: string;

  @Column({ type: "text", default: "" })
  themeId!: string;

  // restaurant admin panel ki theme (owner khud chunta hai)
  @Column({ type: "text", default: "th_coral" })
  panelThemeId!: string;

  @Column({ type: "text", default: "Poppins" })
  font!: string;

  @Column({ type: "text", default: "" })
  logo!: string;

  @Column({ type: "text", default: "" })
  cover!: string;

  @Column({ type: "text", default: "" })
  story!: string;

  @Column({ type: "int", default: 2020 })
  foundedYear!: number;

  @Column({ type: "text", default: "12:00" })
  openingTime!: string;

  @Column({ type: "text", default: "23:59" })
  closingTime!: string;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  areas!: string[];

  @Index()
  @Column({ type: "timestamptz", default: () => "CURRENT_TIMESTAMP" })
  createdAt!: Date;

  @Column({ type: "jsonb", default: () => "'{}'" })
  features!: Record<string, unknown>;

  @Column({ type: "jsonb", default: () => "'{}'" })
  permissions!: Record<string, unknown>;

  @Column({ type: "jsonb", default: () => "'{}'" })
  pos!: Record<string, unknown>;

  @Column({ type: "jsonb", default: () => "'{}'" })
  payments!: Record<string, unknown>;

  @Column({ type: "boolean", default: false })
  brandingDone!: boolean;

  @Column({ type: "boolean", default: false })
  featuresDone!: boolean;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
