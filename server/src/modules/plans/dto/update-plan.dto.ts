import { ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, ValidateIf } from 'class-validator';

export class UpdatePlanDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(160) tagline?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) priceVnd?: number;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(0) compareVnd?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) durationDays?: number;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @ValidateIf((_, v) => v !== null) @IsInt() @Min(1) maxProjects?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(5) maxSeconds?: number;
  @ApiPropertyOptional() @IsOptional() @IsArray() @ArrayNotEmpty() @IsIn(['720p', '1080p', '4K'], { each: true }) resolutions?: string[];
  @ApiPropertyOptional() @IsOptional() @IsBoolean() watermark?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(0) aiClips?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() brand?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsIn(['no', 'yes', 'multi']) clientWork?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(100) storageMb?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() highlight?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() active?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() sortOrder?: number;
}
