import { IsIn, IsInt, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class PlaceOrderDto {
  @IsString() restaurantId!: string;
  @IsOptional() @IsString() table?: string;
  @IsOptional() @IsIn(["dine-in", "takeaway", "delivery"]) type?: string;
  @IsOptional() @IsString() customer?: string;
  @IsInt() @Min(1) items!: number;
  @IsNumber() @Min(0) total!: number;
  @IsOptional() @IsString() seating?: string;
}

export class OrderStatusDto {
  @IsIn(["pending", "accepted", "preparing", "ready", "served", "completed", "cancelled"]) status!: string;
}

export class OrderPaymentDto {
  @IsIn(["cash", "card", "jazzcash", "easypaisa", "cod", "unpaid"]) payment!: string;
}
