const PLAN_CONFIG = {
  FREE: {
    label: 'Gratuito',
    signalDelayMs: 30000,
    maxSignals: 50,
    games: ['crash', 'spaceman', 'aviator'],
    realtime: false,
    priceMonth: 0,
  },
  PREMIUM: {
    label: 'Premium',
    signalDelayMs: 0,
    maxSignals: 500,
    games: ['crash', 'spaceman', 'aviator', 'double', 'bacbo'],
    realtime: true,
    priceMonth: 29.90,
  },
  PRO: {
    label: 'Profissional',
    signalDelayMs: 0,
    maxSignals: 99999,
    games: ['crash', 'spaceman', 'aviator', 'double', 'bacbo'],
    realtime: true,
    priceMonth: 59.90,
  },
};

function getPlan(planName) {
  return PLAN_CONFIG[planName] || PLAN_CONFIG.FREE;
}

module.exports = { PLAN_CONFIG, getPlan };
