import { IsArray, IsOptional, IsString, MaxLength } from "class-validator";

export class AdvisorDto {
  @IsString() restaurantId!: string;
  @IsString() @MaxLength(1000) question!: string;
}

export class ChatDto {
  @IsString() @MaxLength(1000) message!: string;
  @IsOptional() @IsString() restaurantId?: string;
  @IsOptional() @IsArray() history?: { role: "user" | "assistant"; content: string }[];
}
