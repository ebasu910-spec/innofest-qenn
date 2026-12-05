export type SubscriptionPeriod = 'MONTHLY' | 'YEARLY';
export type SubscriptionTarget = 'PRIVATE_LAWYER' | 'LAW_COMPANY';
export type CompanySeatsTier = 'UP_TO_5' | 'UP_TO_15' | 'UP_TO_50' | 'OVER_50';

export interface LawyerPlanOption {
  period: SubscriptionPeriod;
  priceKzt: number;
  discountPercent: number;
}

export interface CompanyTierOption {
  tier: CompanySeatsTier;
  seatsLimit: number;
  monthlyKzt: number;
  yearlyKzt: number;
}

export const PRIVATE_LAWYER_PLANS: Record<SubscriptionPeriod, LawyerPlanOption> = {
  MONTHLY: {
    period: 'MONTHLY',
    priceKzt: 15000,
    discountPercent: 0,
  },
  YEARLY: {
    period: 'YEARLY',
    priceKzt: 144000,
    discountPercent: 20,
  },
};

export const COMPANY_SEAT_TIERS: Record<CompanySeatsTier, CompanyTierOption> = {
  UP_TO_5: {
    tier: 'UP_TO_5',
    seatsLimit: 5,
    monthlyKzt: 45000,
    yearlyKzt: 432000,
  },
  UP_TO_15: {
    tier: 'UP_TO_15',
    seatsLimit: 15,
    monthlyKzt: 95000,
    yearlyKzt: 912000,
  },
  UP_TO_50: {
    tier: 'UP_TO_50',
    seatsLimit: 50,
    monthlyKzt: 190000,
    yearlyKzt: 1824000,
  },
  OVER_50: {
    tier: 'OVER_50',
    seatsLimit: 200,
    monthlyKzt: 320000,
    yearlyKzt: 3072000,
  },
};

export function resolveCompanyTierByLawyerCount(count: number): CompanySeatsTier {
  if (count <= 5) return 'UP_TO_5';
  if (count <= 15) return 'UP_TO_15';
  if (count <= 50) return 'UP_TO_50';
  return 'OVER_50';
}

export function calculateSubscriptionPrice(params: {
  targetType: SubscriptionTarget;
  period: SubscriptionPeriod;
  seatsTier?: CompanySeatsTier;
}): { priceKzt: number; seatsLimit: number; seatsTier: string } {
  if (params.targetType === 'PRIVATE_LAWYER') {
    const plan = PRIVATE_LAWYER_PLANS[params.period];
    return {
      priceKzt: plan.priceKzt,
      seatsLimit: 1,
      seatsTier: 'SINGLE',
    };
  }
  const tierKey = params.seatsTier ?? 'UP_TO_5';
  const tier = COMPANY_SEAT_TIERS[tierKey];
  return {
    priceKzt: params.period === 'YEARLY' ? tier.yearlyKzt : tier.monthlyKzt,
    seatsLimit: tier.seatsLimit,
    seatsTier: tier.tier,
  };
}
