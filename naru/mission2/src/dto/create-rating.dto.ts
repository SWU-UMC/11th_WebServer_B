import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDefined,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateRatingDto {
  @ApiProperty({ type: 'integer', minimum: 1, example: 550 })
  @IsDefined()
  @IsInt()
  @Min(1)
  movieId: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 5, example: 4 })
  @IsDefined()
  @IsInt()
  @Min(1)
  @Max(5)
  score: number;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    example: '다시 보고 싶은 영화입니다.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  comment?: string | null;
}
