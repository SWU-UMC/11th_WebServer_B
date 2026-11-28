import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Length } from 'class-validator';
import { ERROR_MESSAGES } from '../common/response.constants';

export class MemberUpdateRequestDto {
  @IsString()
  @IsNotEmpty({ message: '닉네임을 입력해주세요.' })
  @Length(2, 12, { message: ERROR_MESSAGES.INVALID_NICKNAME })
  @ApiProperty({ minLength: 2, maxLength: 12, example: '영화팬' })
  nickname: string;
}
