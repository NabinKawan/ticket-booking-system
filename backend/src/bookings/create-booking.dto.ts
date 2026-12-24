import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class BookingItemDto {
  @IsInt()
  tierId: number;

  @IsInt()
  @Min(1)
  @Max(10)
  quantity: number;
}

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique((item: BookingItemDto) => item.tierId, {
    message: 'Duplicate tierId in items',
  })
  @ValidateNested({ each: true })
  @Type(() => BookingItemDto)
  items: BookingItemDto[];
}
