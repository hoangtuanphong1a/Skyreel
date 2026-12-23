import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class GrantPlanDto {
  @ApiProperty({ example: 'month' }) @IsString() planCode!: string;
  @ApiPropertyOptional({ example: 1, description: 'Số kỳ (vd. 3 tháng)' }) @IsOptional() @IsInt() @Min(1) @Max(36) periods?: number;
  @ApiPropertyOptional({ description: 'Số tiền thực thu, bỏ trống = giá gói x số kỳ' }) @IsOptional() @IsInt() @Min(0) priceVnd?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(500) note?: string;
}
