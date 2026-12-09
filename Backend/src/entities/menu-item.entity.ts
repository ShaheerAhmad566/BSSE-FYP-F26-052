import { Column, Entity, Generated, Index, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { MenuCategory } from "./menu-category.entity";
import { Restaurant } from "./restaurant.entity";

@Entity("menu_items")
export class MenuItem {
  // id frontend bhi bana sakta hai (string), is liye PrimaryColumn
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Index()
  @Column({ type: "text" })
  restaurantId!: string;

  @ManyToOne(() => Restaurant, { onDelete: "CASCADE" })
  @JoinColumn({ name: "restaurantId" })
  restaurant?: Restaurant;

  @Index()
  @Column({ type: "text" })
  categoryId!: string;

  @ManyToOne(() => MenuCategory, { onDelete: "CASCADE" })
  @JoinColumn({ name: "categoryId" })
  category?: MenuCategory;

  @Column({ type: "text", default: "" })
  name!: string;

  @Column({ type: "text", default: "" })
  description!: string;

  @Column({ type: "double precision", default: 0 })
  price!: number;

  @Column({ type: "text", default: "" })
  image!: string;

  @Column({ type: "boolean", default: true })
  available!: boolean;

  @Column({ type: "text", default: "" })
  variants!: string;

  @Column({ type: "text", default: "" })
  addons!: string;

  @Column({ type: "int", default: 15 })
  prepTime!: number;

  @Column({ type: "boolean", default: false })
  isVeg!: boolean;

  @Column({ type: "boolean", default: false })
  popular!: boolean;

  // insert order yaad rakhne ke liye (list mein naya upar dikhe) — API mein nahi aata
  @Column({ type: "int", select: false })
  @Generated("increment")
  _seq!: number;
}
