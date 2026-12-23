import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
} from 'class-validator';

// Chuỗi rỗng = xoá giá trị (lưu null).
function emptyToNull({ value }: { value: unknown }) {
  if (value === '') return null;
  return value;
}

export class UpdateWebsiteSettingDto {
  @ApiPropertyOptional({ example: 'SkyReel' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  siteName?: string | null;

  @ApiPropertyOptional({ example: 'support@example.com' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsEmail()
  email?: string | null;

  @ApiPropertyOptional({ example: '0900000000' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  phone?: string | null;

  @ApiPropertyOptional({
    example: 'https://zalo.me/0900000000',
    description: 'Link Zalo hoặc số điện thoại Zalo của người quản lý',
  })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  zaloUrl?: string | null;

  @ApiPropertyOptional({
    description: 'Ảnh QR Zalo dạng data URL (png/jpeg/webp), tối đa ~700 KB',
  })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @Matches(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, {
    message: 'Ảnh QR phải là PNG, JPEG hoặc WEBP',
  })
  @MaxLength(1_000_000, { message: 'Ảnh QR quá lớn (tối đa ~700 KB)' })
  zaloQrImage?: string | null;

  @ApiPropertyOptional({ example: 'https://facebook.com/skyreel' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUrl()
  facebookUrl?: string | null;

  @ApiPropertyOptional({ example: 'https://tiktok.com/@skyreel' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsUrl()
  tiktokUrl?: string | null;

  @ApiPropertyOptional({ example: 'VCB', description: 'Mã ngân hàng theo VietQR' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @Matches(/^[A-Za-z0-9]{2,20}$/)
  bankCode?: string | null;

  @ApiPropertyOptional({ description: 'Số tài khoản nhận chuyển khoản' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @Matches(/^[0-9]{6,20}$/)
  bankAccount?: string | null;

  @ApiPropertyOptional({ description: 'Tên chủ tài khoản (không dấu, viết hoa)' })
  @IsOptional()
  @Transform(emptyToNull)
  @IsString()
  @MaxLength(80)
  bankHolder?: string | null;
}
