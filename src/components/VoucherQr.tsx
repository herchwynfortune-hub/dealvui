'use client'

import { QRCodeSVG } from 'qrcode.react'

/** Renders a voucher's code as a QR client-side, on demand -- no QR image
 * is ever generated or stored server-side. */
export function VoucherQr({ code, size = 160 }: { code: string; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <QRCodeSVG value={code} size={size} />
      <p className="font-mono text-sm tracking-wider">{code}</p>
    </div>
  )
}
