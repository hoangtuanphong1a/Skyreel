import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateUserDto {
  @ApiPropertyOptional({
    example: 'Nguyễn Văn A',
    description: 'Họ và tên người dùng',
  })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional({
    example: 'user@gmail.com',
    description: 'Email người dùng',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({
    example: '0900000001',
    description: 'Số điện thoại',
  })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({
    example: 'user001',
    description: 'Tên đăng nhập',
  })
  // Tên đăng nhập lưu chữ thường: điện thoại hay tự viết hoa chữ đầu khi gõ.
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  username!: string;

  @ApiProperty({
    example: '123456',
    description: 'Mật khẩu',
    minLength: 6,
  })
  @IsString()
  @MinLength(6)
  password!: string;
}
