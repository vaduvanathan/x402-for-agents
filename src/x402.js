/**
 * x402 middleware: return 402 if no valid payment, else allow request to proceed
 */
const config = require('./config');
const { verifyPayment } = require('./payment');
const { getOffering, recordPayment, isPaymentUsed } = require('./db');

const X_PAYMENT = 'x-payment';
const X_PAYMENT_REQUIRED = 'x-payment-required';

function parsePaymentHeader(header) {
  if (!header) return null;
  try {
    const decoded = Buffer.from(header, 'base64').toString('utf-8');
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

function formatPaymentRequired(offering) {
  return {
    amount: offering.priceUsdc,
    recipient: config.paymentRecipient,
    chainId: 84532,
    currency: 'USDC',
    contract: config.usdcContract,
    resourceId: offering.resourceId,
  };
}

async function x402Middleware(req, res, next) {
  const resourceId = req.params.resourceId;
  if (!resourceId) return next();

  const offering = await getOffering(resourceId);
  if (!offering) {
    return res.status(404).json({ error: 'Resource not found' });
  }

  const paymentHeader = req.headers[X_PAYMENT];
  const payment = parsePaymentHeader(paymentHeader);

  if (!payment || !payment.txHash) {
    res.setHeader(X_PAYMENT_REQUIRED, Buffer.from(JSON.stringify(formatPaymentRequired(offering))).toString('base64'));
    return res.status(402).json({
      error: 'Payment Required',
      message: 'Include X-Payment header with base64-encoded payment proof { txHash, chainId, amount }',
      paymentRequired: formatPaymentRequired(offering),
    });
  }

  // Verify payment not reused
  const used = await isPaymentUsed(payment.txHash);
  if (used) {
    return res.status(402).json({ error: 'Payment already used', message: 'This transaction was already spent' });
  }

  const result = await verifyPayment(payment.txHash, offering.priceUsdc, config.paymentRecipient);

  if (!result.valid) {
    return res.status(402).json({ error: 'Invalid payment', message: result.error });
  }

  await recordPayment(payment.txHash, {
    txHash: payment.txHash,
    resourceId,
    amountUsdc: offering.priceUsdc,
    chainId: 84532,
  });

  req.offering = offering;
  req.paymentVerified = true;
  next();
}

module.exports = { x402Middleware, formatPaymentRequired };
