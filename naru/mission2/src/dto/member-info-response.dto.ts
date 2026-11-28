import { ApiProperty } from '@nestjs/swagger';
import { Member } from '../entity/member.entity';

export class MemberInfoResponseDto {
  @ApiProperty({ format: 'email', example: 'challenger@example.com' })
  email: string;
  @ApiProperty({ example: '영화조아' })
  nickname: string;
  @ApiProperty({ type: String, format: 'date-time' })
  createdAt: Date;

  // 비밀번호를 제외한 회원 정보 변환
  static from(member: Member): MemberInfoResponseDto {
    return {
      email: member.email,
      nickname: member.nickname,
      createdAt: member.createdAt,
    };
  }
}
