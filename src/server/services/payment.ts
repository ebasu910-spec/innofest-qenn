import crypto from 'node:crypto';
import {
  calculateSubscriptionPrice,
  type CompanySeatsTier,
  type SubscriptionPeriod,
  type SubscriptionTarget,
} from '../../shared/pricing.config.ts';

export interface PaymentResult {
  success: boolean;
  transactionId: string;
  amountKzt: number;
  provider: string;
  paidAt: string;
}

export interface PaymentProvider {
  chargeSubscription(params: {
    userId: string;
    targetType: SubscriptionTarget;
    period: SubscriptionPeriod;
    seatsTier?: CompanySeatsTier;
  }): Promise<PaymentResult>;
}

class MockKazakhstanPaymentProvider implements PaymentProvider {
  async chargeSubscription(params: {
    userId: string;
    targetType: SubscriptionTarget;
    period: SubscriptionPeriod;
    seatsTier?: CompanySeatsTier;
  }): Promise<PaymentResult> {
    const {priceKzt} = calculateSubscriptionPrice(params);
    return {
      success: true,
      transactionId: `TXN-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
      amountKzt: priceKzt,
      provider: process.env.PAYMENT_PROVIDER || 'mock',
      paidAt: new Date().toISOString(),
    };
  }
}

export const paymentService: PaymentProvider = new MockKazakhstanPaymentProvider();
