import { TEST_CARDS, type TestCard } from '@/payments/test-cards';
import { IsIn } from 'class-validator';

export class PayBookingDto {
  @IsIn(TEST_CARDS)
  card: TestCard;
}
