import { ApiProperty } from '@nestjs/swagger';
import { SUCCESS_RESPONSES } from '../common/response.constants';
import { Member } from '../entity/member.entity';

export class CreateMemberResponseDto {
  @ApiProperty({ example: true })
  readonly isSuccess = true;
  @ApiProperty({ example: SUCCESS_RESPONSES.MEMBER_CREATED.code })
  readonly code = SUCCESS_RESPONSES.MEMBER_CREATED.code;
  @ApiProperty({ example: SUCCESS_RESPONSES.MEMBER_CREATED.message })
  readonly message = SUCCESS_RESPONSES.MEMBER_CREATED.message;
  @ApiProperty({
    type: 'object',
    required: ['memberId', 'email', 'nickname'],
    properties: {
      memberId: { type: 'integer', example: 1 },
      email: {
        type: 'string',
        format: 'email',
        example: 'challenger@example.com',
      },
      nickname: { type: 'string', example: '영화조아' },
    },
  })
  readonly result: { memberId: number; email: string; nickname: string };

  constructor(member: Member) {
    this.result = {
      memberId: member.memberId,
      email: member.email,
      nickname: member.nickname,
    };
  }
}
