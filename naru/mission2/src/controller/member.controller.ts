import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { MemberUpdateRequestDto } from '../dto/member-update-request.dto';
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard } from '../guard/auth.guard';
import {
  ERROR_MESSAGES,
  MEMBER_CONFLICTS,
  SUCCESS_RESPONSES,
} from '../common/response.constants';
import { CreateMemberDto } from '../dto/create-member.dto';
import { CreateMemberResponseDto } from '../dto/create-member-response.dto';
import { CheckResponseDto } from '../dto/check-response.dto';
import { RatingResponseDto } from '../dto/rating-response.dto';
import { EmailValidationPipe } from '../pipe/email-validation.pipe';
import { NicknameValidationPipe } from '../pipe/nickname-validation.pipe';
import {
  RatingsPaginationPipe,
  type RatingsPagination,
} from '../pipe/ratings-pagination.pipe';
import { MemberService } from '../service/member.service';
import { RatingService } from '../service/rating.service';
import { MemberInfoResponseDto } from '../dto/member-info-response.dto';
import {
  ApiFailureResponse,
  ApiProtectedErrors,
  ApiSuccessResponse,
} from '../swagger/api-response.decorator';

const memberNotFound = {
  code: 'MEMBER404_1',
  message: ERROR_MESSAGES.MEMBER_NOT_FOUND,
};

@ApiTags('회원')
@Controller('members')
export class MemberController {
  constructor(
    private readonly memberService: MemberService,
    private readonly ratingService: RatingService,
  ) {}

  @ApiOperation({
    summary: '회원가입',
    description: '이메일, 닉네임, 비밀번호로 회원을 등록하는 공개 API입니다.',
  })
  @ApiCreatedResponse({ type: CreateMemberResponseDto })
  @ApiFailureResponse(400, [
    { code: 'COMMON400', message: ERROR_MESSAGES.INVALID_PASSWORD },
  ])
  @ApiFailureResponse(409, [
    MEMBER_CONFLICTS.email,
    MEMBER_CONFLICTS.nickname,
    { code: 'COMMON409', message: ERROR_MESSAGES.MEMBER_DUPLICATE },
  ])
  @Post()
  createMember(
    @Body()
    dto: CreateMemberDto,
  ): Promise<CreateMemberResponseDto> {
    return this.memberService.createMember(dto);
  }

  @ApiOperation({ summary: '내 정보 조회' })
  @ApiProtectedErrors()
  @ApiSuccessResponse(
    200,
    SUCCESS_RESPONSES.MEMBER_INFO.message,
    MemberInfoResponseDto,
  )
  @ApiFailureResponse(404, [memberNotFound])
  @Get('me')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  async getMyInfo(@Req() request: Request & { memberId: number }) {
    const result = await this.memberService.getMyInfo(request.memberId);
    return {
      isSuccess: true,
      ...SUCCESS_RESPONSES.MEMBER_INFO,
      result,
    };
  }

  @ApiOperation({ summary: '내 닉네임 수정' })
  @ApiProtectedErrors()
  @ApiSuccessResponse(
    200,
    SUCCESS_RESPONSES.MEMBER_UPDATED.message,
    MemberInfoResponseDto,
  )
  @ApiFailureResponse(400, [
    { code: 'COMMON400', message: ERROR_MESSAGES.INVALID_NICKNAME },
  ])
  @ApiFailureResponse(404, [memberNotFound])
  @ApiFailureResponse(409, [
    { code: 'MEMBER409_1', message: MEMBER_CONFLICTS.nickname.message },
  ])
  @Patch('me')
  @ApiBearerAuth()
  @UseGuards(AuthGuard)
  async updateMyInfo(
    @Req() request: Request & { memberId: number },
    @Body() dto: MemberUpdateRequestDto,
  ) {
    const result = await this.memberService.updateMyInfo(request.memberId, dto);
    return {
      isSuccess: true,
      ...SUCCESS_RESPONSES.MEMBER_UPDATED,
      result,
    };
  }

  @ApiOperation({ summary: '닉네임 사용 가능 여부 조회' })
  @ApiOkResponse({ type: CheckResponseDto })
  @ApiFailureResponse(400, [
    { code: 'COMMON400', message: ERROR_MESSAGES.INVALID_NICKNAME },
  ])
  @Get(['nickname', 'nickname/:nickname'])
  async checkNickname(
    @Param('nickname') nicknameParam?: string,
    @Query('nickname') nicknameQuery?: string,
  ): Promise<CheckResponseDto> {
    const nickname = new NicknameValidationPipe().transform(
      nicknameParam ?? nicknameQuery,
    );
    const available = await this.memberService.isNicknameAvailable(nickname);
    return new CheckResponseDto(available);
  }

  @ApiOperation({ summary: '이메일 사용 가능 여부 조회' })
  @ApiOkResponse({ type: CheckResponseDto })
  @ApiFailureResponse(400, [
    { code: 'COMMON400', message: ERROR_MESSAGES.INVALID_EMAIL },
  ])
  @Get(['email', 'email/:email'])
  async checkEmail(
    @Param('email') emailParam?: string,
    @Query('email') emailQuery?: string,
  ): Promise<CheckResponseDto> {
    const email = new EmailValidationPipe().transform(emailParam ?? emailQuery);
    const available = await this.memberService.isEmailAvailable(email);
    return new CheckResponseDto(available);
  }

  @ApiOperation({
    summary: '유저별 평점 조회',
    description: '회원의 평점을 최신순으로 조회하는 공개 API입니다.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    schema: { type: 'integer', minimum: 0, default: 0 },
  })
  @ApiQuery({
    name: 'size',
    required: false,
    schema: { type: 'integer', minimum: 1, default: 10 },
  })
  @ApiOkResponse({ type: RatingResponseDto, isArray: true })
  @ApiFailureResponse(400, [
    {
      code: 'COMMON400',
      message: ERROR_MESSAGES.INVALID_PAGINATION('page', 0),
    },
  ])
  @ApiFailureResponse(404, [
    { code: 'COMMON404', message: ERROR_MESSAGES.MEMBER_NOT_FOUND },
  ])
  @Get(':memberId/ratings')
  getRatingsByMemberId(
    @Param('memberId', ParseIntPipe) memberId: number,
    @Query(new RatingsPaginationPipe()) pagination: RatingsPagination,
  ): Promise<RatingResponseDto[]> {
    return this.ratingService.getRatingsByMemberId(
      memberId,
      pagination.page,
      pagination.size,
    );
  }
}
