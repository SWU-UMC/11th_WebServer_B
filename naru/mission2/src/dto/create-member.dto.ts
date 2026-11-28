import { ApiProperty } from '@nestjs/swagger';
import { ERROR_MESSAGES } from '../common/response.constants';
import {
  IsDefined,
  IsEmail,
  IsString,
  Length,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateMemberDto {
  @IsDefined()
  @IsString()
  @IsEmail()
  @ApiProperty({ format: 'email', example: 'challenger@example.com' })
  email: string;

  @IsDefined()
  @IsString()
  @Length(2, 12)
  @ApiProperty({ minLength: 2, maxLength: 12, example: '영화조아' })
  nickname: string;

  @IsDefined()
  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])[\s\S]+$/, {
    message: ERROR_MESSAGES.INVALID_PASSWORD,
  })
  @ApiProperty({
    format: 'password',
    writeOnly: true,
    minLength: 8,
    description: '영문 대문자·소문자·숫자·특수문자 포함',
    example: 'MoviePass1!',
  })
  password: string;
}
