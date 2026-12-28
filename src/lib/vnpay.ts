import 'server-only'
import crypto from 'node:crypto'

// TODO: swap VNPAY_TMN_CODE / VNPAY_HASH_SECRET for production credentials
// once VNPay approves the merchant account. Registering that account is the
// business owner's own responsibility -- this module only talks to
// whichever environment (sandbox or production) the configured
// VNPAY_PAY_URL and credentials point at.
const TMN_CODE = process.env.VNPAY_TMN_CODE
const HASH_SECRET = process.env.VNPAY_HASH_SECRET
const PAY_URL = process.env.VNPAY_PAY_URL
const RETURN_URL = process.env.VNPAY_RETURN_URL

function requireConfig() {
  if (!TMN_CODE || !HASH_SECRET || !PAY_URL || !RETURN_URL) {
    throw new Error('Missing VNPAY_TMN_CODE, VNPAY_HASH_SECRET, VNPAY_PAY_URL, or VNPAY_RETURN_URL')
  }
  return { TMN_CODE, HASH_SECRET, PAY_URL, RETURN_URL }
}

/** VNPay's own quirky encoding: percent-encode, then turn %20 back into a
 * literal '+' (matches the official sample code in every language VNPay
 * publishes). Both signing and verification must use this exact encoding,
 * since the signature is computed over the encoded string, not the raw one. */
function vnpEncode(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, '+')
}

/** Sorts params by key (ASCII) and builds the exact `key=value&key=value...`
 * string VNPay signs -- both when building the outbound payment URL and
 * when verifying an inbound IPN call. */
function buildSignData(params: Record<string, string>): string {
  return Object.keys(params)
    .sort()
    .map((key) => `${key}=${vnpEncode(params[key])}`)
    .join('&')
}

function hmacSha512Hex(data: string, secret: string): string {
  return crypto.createHmac('sha512', secret).update(Buffer.from(data, 'utf-8')).digest('hex')
}

/** yyyyMMddHHmmss in GMT+7, as VNPay requires for vnp_CreateDate. */
function formatVnpDate(date: Date): string {
  const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000)
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    `${vnTime.getUTCFullYear()}${pad(vnTime.getUTCMonth() + 1)}${pad(vnTime.getUTCDate())}` +
    `${pad(vnTime.getUTCHours())}${pad(vnTime.getUTCMinutes())}${pad(vnTime.getUTCSeconds())}`
  )
}

export interface BuildPaymentUrlInput {
  txnRef: string
  /** Total order amount in whole VND (not multiplied by 100 yet -- that's done here). */
  amountVnd: number
  orderInfo: string
  ipAddr: string
  locale?: 'vn' | 'en'
}

export function buildPaymentUrl(input: BuildPaymentUrlInput): string {
  const { TMN_CODE, HASH_SECRET, PAY_URL, RETURN_URL } = requireConfig()

  const params: Record<string, string> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: TMN_CODE,
    vnp_Amount: String(Math.round(input.amountVnd * 100)),
    vnp_CurrCode: 'VND',
    vnp_TxnRef: input.txnRef,
    vnp_OrderInfo: input.orderInfo,
    vnp_OrderType: 'other',
    vnp_Locale: input.locale ?? 'vn',
    vnp_ReturnUrl: RETURN_URL,
    vnp_IpAddr: input.ipAddr,
    vnp_CreateDate: formatVnpDate(new Date()),
  }

  const signData = buildSignData(params)
  const secureHash = hmacSha512Hex(signData, HASH_SECRET)

  return `${PAY_URL}?${signData}&vnp_SecureHash=${secureHash}`
}

export interface VerifiedIpn {
  valid: boolean
  txnRef: string
  amountVnd: number
  responseCode: string
  transactionNo: string
}

/** Verifies the HMAC-SHA512 signature on an inbound IPN (or return-URL)
 * query. Strips vnp_SecureHash/vnp_SecureHashType before recomputing, per
 * VNPay's spec, and compares with a constant-time comparison. */
export function verifyIpnSignature(query: Record<string, string>): VerifiedIpn {
  const { HASH_SECRET } = requireConfig()

  const { vnp_SecureHash, vnp_SecureHashType, ...rest } = query
  void vnp_SecureHashType

  const signData = buildSignData(rest)
  const expectedHash = hmacSha512Hex(signData, HASH_SECRET)

  const received = Buffer.from(vnp_SecureHash ?? '', 'utf-8')
  const expected = Buffer.from(expectedHash, 'utf-8')
  const valid = received.length === expected.length && crypto.timingSafeEqual(received, expected)

  return {
    valid,
    txnRef: rest.vnp_TxnRef ?? '',
    amountVnd: Number(rest.vnp_Amount ?? '0') / 100,
    responseCode: rest.vnp_ResponseCode ?? '',
    transactionNo: rest.vnp_TransactionNo ?? '',
  }
}
