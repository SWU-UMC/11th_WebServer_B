import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { AuthGuard } from '../guard/auth.guard';
import {
  ERROR_MESSAGES,
  SUCCESS_RESPONSES,
} from '../common/response.constants';
import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CreateRatingDto } from '../dto/create-rating.dto';
import { UpdateRatingDto } from '../dto/update-rating.dto';
import { RatingService } from '../service/rating.service';
import { RatingResponseDto } from '../dto/rating-response.dto';
import {
  ApiFailureResponse,
  ApiProtectedErrors,
  ApiSuccessResponse,
} from '../swagger/api-response.decorator';

const ratingNotFound = {
  code: 'RATING404_1',
  message: ERROR_MESSAGES.RATING_NOT_FOUND,
};
const ratingForbidden = {
  code: 'RATING403_1',
  message: ERROR_MESSAGES.RATING_FORBIDDEN,
};

@ApiTags('평점')
@ApiBearerAuth()
@ApiProtectedErrors()
@Controller('ratings')
@UseGuards(AuthGuard)
export class RatingController {
  constructor(private readonly ratingService: RatingService) {}

  @ApiOperation({
    summary: '평점 등록',
    description: '로그인한 회원이 영화에 평점을 등록합니다.',
  })
  @ApiSuccessResponse(
    201,
    SUCCESS_RESPONSES.RATING_CREATED.message,
    RatingResponseDto,
  )
  @ApiFailureResponse(400, [
    { code: 'COMMON400', message: 'movieId must not be less than 1' },
  ])
  @ApiFailureResponse(404, [
    { code: 'MEMBER404_1', message: ERROR_MESSAGES.MEMBER_NOT_FOUND },
  ])
  @ApiFailureResponse(409, [
    { code: 'RATING409_1', message: ERROR_MESSAGES.RATING_DUPLICATE },
  ])
  @Post()
  async createRating(
    @Req() request: Request & { memberId: number },
    @Body() dto: CreateRatingDto,
  ) {
    const result = await this.ratingService.createRating(request.memberId, dto);
    return {
      isSuccess: true,
      ...SUCCESS_RESPONSES.RATING_CREATED,
      result,
    };
  }

  @ApiOperation({
    summary: '내 평점 수정',
    description:
      '점수를 수정합니다. comment 생략 시 기존 값을 유지하고 null을 보내면 지웁니다.',
  })
  @ApiSuccessResponse(
    200,
    SUCCESS_RESPONSES.RATING_UPDATED.message,
    RatingResponseDto,
  )
  @ApiFailureResponse(400, [
    {
      code: 'COMMON400',
      message: 'Validation failed (numeric string is expected)',
    },
  ])
  @ApiFailureResponse(403, [ratingForbidden])
  @ApiFailureResponse(404, [ratingNotFound])
  @Patch(':ratingId')
  async updateRating(
    @Req() request: Request & { memberId: number },
    @Param('ratingId', ParseIntPipe) ratingId: number,
    @Body() dto: UpdateRatingDto,
  ) {
    const result = await this.ratingService.updateRating(
      request.memberId,
      ratingId,
      dto,
    );
    return {
      isSuccess: true,
      ...SUCCESS_RESPONSES.RATING_UPDATED,
      result,
    };
  }

  @ApiOperation({
    summary: '내 평점 삭제',
    description: '로그인한 회원이 자신의 평점을 삭제합니다.',
  })
  @ApiSuccessResponse(200, SUCCESS_RESPONSES.RATING_DELETED.message)
  @ApiFailureResponse(400, [
    {
      code: 'COMMON400',
      message: 'Validation failed (numeric string is expected)',
    },
  ])
  @ApiFailureResponse(403, [ratingForbidden])
  @ApiFailureResponse(404, [ratingNotFound])
  @Delete(':ratingId')
  @HttpCode(HttpStatus.OK)
  async deleteRating(
    @Req() request: Request & { memberId: number },
    @Param('ratingId', ParseIntPipe) ratingId: number,
  ) {
    await this.ratingService.deleteRating(request.memberId, ratingId);
    return {
      isSuccess: true,
      ...SUCCESS_RESPONSES.RATING_DELETED,
      result: null,
    };
  }
}
