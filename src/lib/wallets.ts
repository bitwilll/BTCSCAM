import QRCode from "qrcode";
import { prisma } from "@/lib/db";
import { isPlaceholderAddress } from "@/lib/constants";

export type PayMethod = { method: string; label: string; network: string };

/** Active payment methods that have a real receiving address, in display order. */
export async function payableMethods(): Promise<PayMethod[]> {
  const rows = await prisma.cryptoWallet
    .findMany({ where: { isActive: true }, orderBy: { order: "asc" } })
    .catch(() => []);
  return rows
    .filter((w) => !isPlaceholderAddress(w.address))
    .map((w) => ({ method: w.method, label: w.label, network: w.network }));
}

/**
 * QR code for a receiving address, as an SVG string. Always dark modules on a white
 * field with a quiet zone, whatever the surface it sits on: scanners need that contrast.
 */
export const addressQr = (address: string) =>
  QRCode.toString(address, {
    type: "svg",
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#101010", light: "#ffffff" },
  });
