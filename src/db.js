const offerings = new Map();
const payments = new Map();

const DEMO_OFFERINGS = [
  { id: 'weather:mumbai', resourceId: 'weather:mumbai', providerId: 'demo', name: 'Mumbai Weather', description: 'Current weather for Mumbai', priceUsdc: '100000', schema: {}, data: { temp: 32, humidity: 72, condition: 'Partly cloudy' } },
  { id: 'price:eth-usd', resourceId: 'price:eth-usd', providerId: 'demo', name: 'ETH/USD Price', description: 'Mock ETH price', priceUsdc: '50000', schema: {}, data: { price: 2650.42, currency: 'USD' } },
  { id: 'agent:stats', resourceId: 'agent:stats', providerId: 'demo', name: 'Agent Stats', description: 'Sample agent metrics', priceUsdc: '200000', schema: {}, data: { requestsToday: 142, activeAgents: 8 } },
];

DEMO_OFFERINGS.forEach((o) => offerings.set(o.resourceId, o));

async function getOffering(resourceId) {
  return offerings.get(resourceId) || null;
}

async function getAllOfferings() {
  return Array.from(offerings.values());
}

async function recordPayment(paymentId, data) {
  payments.set(paymentId, { ...data, createdAt: new Date() });
  return data;
}

async function isPaymentUsed(txHash) {
  for (const [, p] of payments) {
    if (p.txHash === txHash) return true;
  }
  return false;
}

module.exports = { getOffering, getAllOfferings, recordPayment, isPaymentUsed };
