import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

import { CreateUserDto } from './create-user.dto';

export class CreateManyUsersDto {
  @ApiProperty({
    type: [CreateUserDto],
    description: 'Danh sách user cần tạo',
    example: [
      {
        fullName: 'Nguyễn Văn A',
        email: 'a@gmail.com',
        phone: '0900000001',
        username: 'user001',
        password: '123456',
      },
      {
        fullName: 'Nguyễn Văn B',
        email: 'b@gmail.com',
        phone: '0900000002',
        username: 'user002',
        password: '123456',
      },
    ],
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateUserDto)
  users!: CreateUserDto[];
}
