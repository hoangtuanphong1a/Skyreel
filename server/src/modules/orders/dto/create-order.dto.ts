import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateOrderDto {
  @ApiProperty({ example: 'month' }) @IsString() @IsIn(['day', 'week', 'month', 'year']) planCode!: string;
  @ApiPropertyOptional({ example: 1, description: 'Số kỳ mua (vd. 3 tháng)' }) @IsOptional() @IsInt() @Min(1) @Max(12) periods?: number;
}

export class ConfirmOrderDto {
  @ApiPropertyOptional({ description: 'Mã giao dịch ngân hàng' }) @IsOptional() @IsString() @MaxLength(100) bankRef?: string;
}
