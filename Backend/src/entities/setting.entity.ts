import { Column, Entity, PrimaryColumn } from "typeorm";

// settings / ai / profile — har ek JSON document ki surat mein
@Entity("settings")
export class Setting {
  @PrimaryColumn({ type: "text" })
  key!: string;

  @Column({ type: "jsonb" })
  value!: Record<string, unknown>;
}
