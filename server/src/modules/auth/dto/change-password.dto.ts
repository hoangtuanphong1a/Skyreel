import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @ApiProperty({ example: 'matkhau-cu' })
  @IsString()
  currentPassword!: string;

  @ApiProperty({ example: 'matkhau-moi', minLength: 6 })
  @IsString()
  @MinLength(6)
  newPassword!: string;
}
