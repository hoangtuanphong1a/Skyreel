import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsBoolean, IsInt, IsISO8601, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class CreateTagDto {
  @ApiProperty({ example: 'Môi giới' }) @IsString() @MinLength(1) @MaxLength(40) name!: string;
  @ApiPropertyOptional({ example: '#0077b6' }) @IsOptional() @Matches(/^#[0-9a-fA-F]{6}$/) color?: string;
}

export class SetTagsDto {
  @ApiProperty({ type: [Number] }) @IsArray() @ArrayMaxSize(20) @IsInt({ each: true }) tagIds!: number[];
}

export class CreateTaskDto {
  @ApiProperty({ example: 'Gọi nhắc gia hạn' }) @IsString() @MinLength(1) @MaxLength(200) title!: string;
  @ApiPropertyOptional({ example: '2026-12-30T09:00:00.000Z' }) @IsOptional() @IsISO8601() dueAt?: string;
}

export class UpdateTaskDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) @MaxLength(200) title?: string;
  @ApiPropertyOptional({ nullable: true }) @IsOptional() @ValidateIf((_, v) => v !== null) @IsISO8601() dueAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() done?: boolean;
}
