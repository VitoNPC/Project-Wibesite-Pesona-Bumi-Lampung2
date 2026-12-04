const midtransClient = require('midtrans-client');

const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
const clientKey = process.env.MIDTRANS_CLIENT_KEY || '';

const snap = new midtransClient.Snap({
  isProduction,
  serverKey,
  clientKey
});

const coreApi = new midtransClient.CoreApi({
  isProduction,
  serverKey,
  clientKey
});

const mapMidtransStatus = (transactionStatus, fraudStatus) => {
  if (transactionStatus === 'capture') {
    if (fraudStatus === 'challenge') return 'pending';
    if (fraudStatus === 'accept') return 'paid';
    return 'failed';
  }
  if (transactionStatus === 'settlement') return 'paid';
  if (transactionStatus === 'pending') return 'pending';
  if (transactionStatus === 'expire') return 'expired';
  if (transactionStatus === 'cancel') return 'cancelled';
  if (transactionStatus === 'deny') return 'failed';
  return 'pending';
};

module.exports = {
  snap,
  coreApi,
  isProduction,
  clientKey,
  serverKey,
  mapMidtransStatus
};
