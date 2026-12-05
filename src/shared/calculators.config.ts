// Official reference rates for Kazakhstan legal calculators (all results are indicative / ориентировочно)
export const KZ_RATES_CONFIG = {
  year: 2026,
  mrpKzt: 3932, // Месячный расчётный показатель (ориентировочно, проверяйте актуальный закон о республиканском бюджете)
  mzpKzt: 85000, // Минимальная заработная плата (справочно)
  nationalBankBaseRatePercent: 14.25, // Базовая ставка НБ РК (справочно для расчёта законной неустойки по ст. 353 ГК РК)
  courtFee: {
    individualPropertyPercent: 0.01, // 1% от суммы иска (пп. 1 п. 1 ст. 610 НК РК)
    legalEntityPropertyPercent: 0.03, // 3% от суммы иска
    individualNonPropertyMrp: 0.5, // 0.5 МРП
    divorceMrp: 0.3, // 0.3 МРП
    administrativeClaimIndividualMrp: 0.3, // 0.3 МРП (АППК)
  },
  limitationPeriods: {
    generalCivilYears: 3, // ст. 178 ГК РК
    laborRecoverySalaryYears: 1, // ст. 160 ТК РК
    laborReinstatementMonths: 1, // ст. 160 ТК РК (с вручения копии приказа)
    adminAppealMonths: 3, // ст. 136 АППК РК
  },
  alimonyShares: {
    oneChild: 0.25, // ст. 139 КоБС РК (1/4)
    twoChildren: 1 / 3, // 1/3
    threeOrMoreChildren: 0.5, // 1/2
  },
};

export function calculateCourtFeeKzt(params: {
  claimKind: 'PROPERTY_INDIVIDUAL' | 'PROPERTY_LEGAL' | 'NON_PROPERTY' | 'DIVORCE' | 'ADMIN_INDIVIDUAL';
  claimAmountKzt?: number;
}): {feeKzt: number; legalBasisRu: string; legalBasisKk: string} {
  const mrp = KZ_RATES_CONFIG.mrpKzt;
  switch (params.claimKind) {
    case 'PROPERTY_INDIVIDUAL': {
      const amount = Math.max(0, params.claimAmountKzt || 0);
      return {
        feeKzt: Math.round(amount * KZ_RATES_CONFIG.courtFee.individualPropertyPercent),
        legalBasisRu: '1% от цены иска (пп. 1 п. 1 ст. 610 Налогового кодекса РК)',
        legalBasisKk: 'Талап қою бағасының 1% (ҚР Салық кодексінің 610-бабы 1-тармағы 1-тармақшасы)',
      };
    }
    case 'PROPERTY_LEGAL': {
      const amount = Math.max(0, params.claimAmountKzt || 0);
      return {
        feeKzt: Math.round(amount * KZ_RATES_CONFIG.courtFee.legalEntityPropertyPercent),
        legalBasisRu: '3% от цены иска для юридических лиц (пп. 1 п. 1 ст. 610 НК РК)',
        legalBasisKk: 'Заңды тұлғалар үшін талап қою бағасының 3% (ҚР СК 610-б.)',
      };
    }
    case 'DIVORCE':
      return {
        feeKzt: Math.round(mrp * KZ_RATES_CONFIG.courtFee.divorceMrp),
        legalBasisRu: '0,3 МРП — расторжение брака (ст. 610 НК РК)',
        legalBasisKk: '0,3 АЕК — некені бұзу туралы талап (ҚР СК 610-б.)',
      };
    case 'ADMIN_INDIVIDUAL':
      return {
        feeKzt: Math.round(mrp * KZ_RATES_CONFIG.courtFee.administrativeClaimIndividualMrp),
        legalBasisRu: '0,3 МРП — административный иск физлица (ст. 610 НК РК, АППК)',
        legalBasisKk: '0,3 АЕК — жеке тұлғаның әкімшілік талабы (ҚР СК 610-б.)',
      };
    default:
      return {
        feeKzt: Math.round(mrp * KZ_RATES_CONFIG.courtFee.individualNonPropertyMrp),
        legalBasisRu: '0,5 МРП — требование неимущественного характера (ст. 610 НК РК)',
        legalBasisKk: '0,5 АЕК — мүліктік емес сипаттағы талап (ҚР СК 610-б.)',
      };
  }
}

export function calculateAlimonyKzt(monthlyNetIncomeKzt: number, childrenCount: number): {
  amountKzt: number;
  shareLabel: string;
} {
  const income = Math.max(0, monthlyNetIncomeKzt);
  if (childrenCount <= 1) {
    return {amountKzt: Math.round(income * KZ_RATES_CONFIG.alimonyShares.oneChild), shareLabel: '25% (1/4)'};
  }
  if (childrenCount === 2) {
    return {amountKzt: Math.round(income * KZ_RATES_CONFIG.alimonyShares.twoChildren), shareLabel: '33.3% (1/3)'};
  }
  return {amountKzt: Math.round(income * KZ_RATES_CONFIG.alimonyShares.threeOrMoreChildren), shareLabel: '50% (1/2)'};
}

export function calculatePenaltyKzt(params: {
  principalKzt: number;
  daysOverdue: number;
  dailyRatePercent?: number;
}): {penaltyKzt: number; usedAnnualOrDailyNote: string; usedAnnualOrDailyNoteKk: string} {
  const principal = Math.max(0, params.principalKzt);
  const days = Math.max(0, Math.round(params.daysOverdue));
  if (params.dailyRatePercent && params.dailyRatePercent > 0) {
    const penaltyKzt = Math.round(principal * (params.dailyRatePercent / 100) * days);
    return {
      penaltyKzt,
      usedAnnualOrDailyNote: `${params.dailyRatePercent}% / день × ${days} дн.`,
      usedAnnualOrDailyNoteKk: `${params.dailyRatePercent}% / күн × ${days} күн`,
    };
  }
  // Default legal penalty by Art. 353 Civil Code RK (National Bank base rate / 365)
  const annualRate = KZ_RATES_CONFIG.nationalBankBaseRatePercent / 100;
  const penaltyKzt = Math.round((principal * annualRate * days) / 365);
  return {
    penaltyKzt,
    usedAnnualOrDailyNote: `ст. 353 ГК РК: ${KZ_RATES_CONFIG.nationalBankBaseRatePercent}% годовых / 365 × ${days} дн.`,
    usedAnnualOrDailyNoteKk: `ҚР АК 353-бабы: жылдық ${KZ_RATES_CONFIG.nationalBankBaseRatePercent}% / 365 × ${days} күн`,
  };
}
