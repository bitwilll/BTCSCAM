import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { CRYPTO_METHODS, isPlaceholderAddress } from "../src/lib/constants";

// Publishes the receiving addresses in prisma/wallets.json to an existing database.
//
//   • An address is written only where the wallet row still holds its seed
//     placeholder (or does not exist). An address set in the admin panel is never
//     overwritten.
//   • Methods listed under `retired` are switched off, again only while they still
//     hold a placeholder.
//   • Every address is checked first (bech32 checksum for Bitcoin, base58check for
//     TRON, 20-byte hex for Ethereum). If any fails, nothing is written at all.
//
// Runs in the Vercel production build (see vercel.json) and by hand with
//   pnpm tsx scripts/sync-wallets.ts            — honors DATABASE_URL.
//   pnpm tsx scripts/sync-wallets.ts --check    — validate the file, no database.
// A failure here is logged and never fails the build.

type WalletEntry = { method: string; network: string; address: string };

const sha256 = (b: Buffer) => createHash("sha256").update(b).digest();

// BIP-173 bech32 (segwit v0) checksum.
function validBech32(addr: string): boolean {
  const CHARSET = "qpzry9x8gf2tvdw0s3jn54khce6mua7l";
  if (addr !== addr.toLowerCase()) return false;
  const pos = addr.lastIndexOf("1");
  if (pos < 1 || pos + 7 > addr.length) return false;
  const hrp = addr.slice(0, pos);
  const data = [...addr.slice(pos + 1)].map((c) => CHARSET.indexOf(c));
  if (hrp !== "bc" || data.includes(-1)) return false;
  const GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];
  let chk = 1;
  for (const v of [...[...hrp].map((c) => c.charCodeAt(0) >> 5), 0, ...[...hrp].map((c) => c.charCodeAt(0) & 31), ...data]) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) if ((top >>> i) & 1) chk ^= GEN[i];
  }
  // Witness v0 only (bc1q…): constant 1, and a 20- or 32-byte program.
  return chk === 1 && data[0] === 0 && (addr.length === 42 || addr.length === 62);
}

// TRON: base58check of 0x41 + 20 bytes.
function validTron(addr: string): boolean {
  const ALPHA = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let n = BigInt(0);
  for (const c of addr) {
    const i = ALPHA.indexOf(c);
    if (i < 0) return false;
    n = n * BigInt(58) + BigInt(i);
  }
  const raw = Buffer.from(n.toString(16).padStart(50, "0"), "hex");
  if (raw.length !== 25 || raw[0] !== 0x41) return false;
  return sha256(sha256(raw.subarray(0, 21))).subarray(0, 4).equals(raw.subarray(21));
}

function valid(w: WalletEntry): boolean {
  if (w.method === "BTC") return validBech32(w.address);
  if (w.method === "ETH" || w.method === "USDC") return /^0x[0-9a-fA-F]{40}$/.test(w.address);
  if (w.method === "TRX" || w.method === "USDT") return validTron(w.address);
  return false; // no validator for this asset: refuse rather than publish unchecked
}

async function main() {
  const file = JSON.parse(readFileSync(join(process.cwd(), "prisma", "wallets.json"), "utf8")) as {
    wallets: WalletEntry[];
    retired?: string[];
  };
  const bad = file.wallets.filter((w) => !valid(w));
  if (bad.length) {
    console.error(`sync-wallets: INVALID address for ${bad.map((w) => w.method).join(", ")}. Nothing written.`);
    return;
  }
  console.log(`sync-wallets: ${file.wallets.length} addresses passed their checksum.`);
  if (process.argv.includes("--check")) return;
  if (!process.env.DATABASE_URL) {
    console.log("sync-wallets: no DATABASE_URL, skipping.");
    return;
  }
  if (process.env.VERCEL && process.env.VERCEL_ENV !== "production") {
    console.log("sync-wallets: not a production deployment, skipping.");
    return;
  }

  const prisma = new PrismaClient();
  try {
    for (const w of file.wallets) {
      const meta = CRYPTO_METHODS.find((m) => m.method === w.method);
      const row = await prisma.cryptoWallet.findUnique({ where: { method: w.method } });
      if (!row) {
        await prisma.cryptoWallet.create({
          data: {
            method: w.method,
            label: meta?.label ?? w.method,
            network: w.network,
            address: w.address,
            order: Math.max(0, CRYPTO_METHODS.findIndex((m) => m.method === w.method)),
          },
        });
        console.log(`sync-wallets: ${w.method} created.`);
      } else if (isPlaceholderAddress(row.address)) {
        await prisma.cryptoWallet.update({
          where: { method: w.method },
          data: { address: w.address, network: w.network, isActive: true },
        });
        console.log(`sync-wallets: ${w.method} address published.`);
      } else if (row.address === w.address) {
        if (row.network !== w.network)
          await prisma.cryptoWallet.update({ where: { method: w.method }, data: { network: w.network } });
        console.log(`sync-wallets: ${w.method} already current.`);
      } else {
        console.log(`sync-wallets: ${w.method} kept as set in the admin panel.`);
      }
    }
    for (const method of file.retired ?? []) {
      const row = await prisma.cryptoWallet.findUnique({ where: { method } });
      if (row?.isActive && isPlaceholderAddress(row.address)) {
        await prisma.cryptoWallet.update({ where: { method }, data: { isActive: false } });
        console.log(`sync-wallets: ${method} switched off.`);
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("sync-wallets: failed, continuing the build.", e);
});
