import { IsEmail, IsString, Length, MinLength } from "class-validator";

export class TeamLoginDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(4) password!: string;
}

export class StaffLoginDto {
  @IsString() restaurantId!: string;
  @IsString() @Length(4, 6) pin!: string;
}

export class ChangePasswordDto {
  @IsString() teamMemberId!: string;
  @IsString() currentPassword!: string;
  @IsString() @MinLength(6) newPassword!: string;
}
