const { createPublicClient, http, parseAbi } = require('viem');
const { baseSepolia } = require('viem/chains');
const config = require('./config');

const usdcAbi = parseAbi([
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'function balanceOf(address account) view returns (uint256)',
]);

async function verifyPayment(txHash, expectedAmount, expectedRecipient) {
  const client = createPublicClient({
    chain: baseSepolia,
    transport: http(config.baseSepoliaRpc),
  });

  const hash = txHash.startsWith('0x') ? txHash : '0x' + txHash;
  const receipt = await client.getTransactionReceipt({ hash });
  if (!receipt || receipt.status !== 'success') {
    return { valid: false, error: 'Transaction not found or failed' };
  }

  // USDC Transfer event: Transfer(from, to, value)
  const usdcAddress = config.usdcContract.toLowerCase();
  const transferLog = receipt.logs.find(
    (l) => l.address.toLowerCase() === usdcAddress && l.topics[0]?.toLowerCase() === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
  );

  if (!transferLog) {
    return { valid: false, error: 'No USDC transfer in transaction' };
  }

  // topics[1] = from (padded), topics[2] = to (padded)
  const to = '0x' + transferLog.topics[2].slice(26);
  const value = BigInt(transferLog.data);

  const recipient = config.paymentRecipient.toLowerCase();
  if (to !== recipient) {
    return { valid: false, error: `Wrong recipient: expected ${recipient}, got ${to}` };
  }

  const amount = BigInt(expectedAmount);
  if (value < amount) {
    return { valid: false, error: `Insufficient amount: expected ${amount}, got ${value}` };
  }

  return { valid: true, amount: value.toString(), to };
}

module.exports = { verifyPayment };
