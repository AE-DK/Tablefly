import QRCode from "qrcode";

// The QR code opens the table's answer page on the phone of whoever scans it
export function tableQrSvg(qrToken: string) {
  const appUrl = process.env.APP_URL;
  if (!appUrl) throw new Error("APP_URL is not set");
  return QRCode.toString(`${appUrl}/play/${qrToken}`, {
    type: "svg",
    margin: 1,
  });
}
