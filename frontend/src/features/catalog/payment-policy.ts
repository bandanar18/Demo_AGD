export type PaymentPolicyType = 'full_upfront' | 'half_start_half_end' | 'thirty_thirty_forty';

export interface PaymentPolicyInstallment {
  trigger: 'start' | 'second_status' | 'final_status';
  percent: number;
}

export interface PaymentPolicy {
  type: PaymentPolicyType;
  schedule: PaymentPolicyInstallment[];
}

export const PAYMENT_POLICY_OPTIONS: Array<{ value: PaymentPolicyType; label: string; description: string; schedule: PaymentPolicyInstallment[] }> = [
  {
    value: 'full_upfront',
    label: 'Pago completo al iniciar',
    description: '100% antes de iniciar la operación.',
    schedule: [{ trigger: 'start', percent: 100 }],
  },
  {
    value: 'half_start_half_end',
    label: '50% al iniciar y 50% al terminar',
    description: 'Mitad como anticipo y mitad contra cierre del servicio.',
    schedule: [{ trigger: 'start', percent: 50 }, { trigger: 'final_status', percent: 50 }],
  },
  {
    value: 'thirty_thirty_forty',
    label: '30% / 30% / 40%',
    description: '30% al iniciar, 30% en segundo estado y 40% al finalizar.',
    schedule: [{ trigger: 'start', percent: 30 }, { trigger: 'second_status', percent: 30 }, { trigger: 'final_status', percent: 40 }],
  },
];

const TRIGGER_LABELS: Record<PaymentPolicyInstallment['trigger'], string> = {
  start: 'Inicio',
  second_status: 'Segundo estado',
  final_status: 'Estado final',
};

export function buildPaymentPolicy(type: PaymentPolicyType): PaymentPolicy {
  const option = PAYMENT_POLICY_OPTIONS.find((item) => item.value === type) ?? PAYMENT_POLICY_OPTIONS[0];
  return { type: option.value, schedule: option.schedule };
}

export function getPaymentPolicyLabel(policy?: PaymentPolicy | null): string {
  if (!policy) return 'No configurada';
  return PAYMENT_POLICY_OPTIONS.find((item) => item.value === policy.type)?.label ?? 'Política personalizada';
}

export function getPaymentPolicySummary(policy?: PaymentPolicy | null): string {
  if (!policy?.schedule?.length) return 'Sin hitos de pago definidos.';
  return policy.schedule.map((item) => `${item.percent}% ${TRIGGER_LABELS[item.trigger].toLowerCase()}`).join(' · ');
}
