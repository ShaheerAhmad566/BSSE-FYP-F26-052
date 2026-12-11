import { IsBoolean, IsIn, IsObject, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export const SOURCE_TYPES = ["rtsp", "http", "webcam", "mobile", "file"] as const;

export class CreateCameraDto {
  @IsString() @MinLength(2) @MaxLength(60) name!: string;
  @IsOptional() @IsString() @MaxLength(80) location?: string;
  @IsIn(SOURCE_TYPES as unknown as string[]) sourceType!: string;
  @IsOptional() @IsString() @MaxLength(500) url?: string;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsObject() detections?: Record<string, boolean>;
}

export class UpdateCameraDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(60) name?: string;
  @IsOptional() @IsString() @MaxLength(80) location?: string;
  @IsOptional() @IsIn(SOURCE_TYPES as unknown as string[]) sourceType?: string;
  @IsOptional() @IsString() @MaxLength(500) url?: string;
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @IsObject() detections?: Record<string, boolean>;
}

export class ReviewIncidentDto {
  @IsIn(["confirmed", "dismissed", "needs-review"]) status!: string;
  @IsString() @MinLength(3) @MaxLength(500) note!: string;
  @IsOptional() @IsString() @MaxLength(80) reviewedBy?: string;
}
