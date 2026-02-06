require('dotenv').config();
module.exports = {
  port: process.env.PORT || 8080,
  baseSepoliaRpc: process.env.BASE_SEPOLIA_RPC_URL || 'https://sepolia.base.org',
  usdcContract: process.env.USDC_CONTRACT || '0x036CbD53842c5426634e7929541eC2318f3dCF7e',
  chainId: 84532,
  paymentRecipient: process.env.PAYMENT_RECIPIENT || process.env.WALLET_ADDRESS || '0x0000000000000000000000000000000000000000',
};
