import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

// A real, scannable QR code for `value`, drawn as an image so it also survives the PNG download.
export default function QrCode({ value, size = 96 }: { value: string; size?: number }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, { margin: 0, width: size * 3, errorCorrectionLevel: 'M', color: { dark: '#0f0f0f', light: '#0000' } })
      .then((u) => { if (live) setSrc(u); })
      .catch(() => { if (live) setSrc(''); });
    return () => { live = false; };
  }, [value, size]);
  if (!src) return <div style={{ width: size, height: size }} />;
  return <img className="qr" src={src} width={size} height={size} alt="QR code that opens this portfolio" />;
}
