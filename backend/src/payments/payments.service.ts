import { Injectable } from '@nestjs/common';
import { TestCard } from './test-cards';

@Injectable()
export class PaymentsService {
  // Fake payment
  charge(card: TestCard, _amountCents: number): boolean {
    return card === 'card_ok';
  }
}
