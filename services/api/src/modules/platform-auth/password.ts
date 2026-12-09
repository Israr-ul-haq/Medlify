import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

// scrypt-v1 uses 32 MiB per operation with three passes.
const parameters = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummySalt = randomBytes(16);
const dummyHash = randomBytes(64);

function deriveKey(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, parameters, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await deriveKey(password, salt);
  return `scrypt-v1:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, encoded?: string): Promise<boolean> {
  const parts = encoded?.match(/^scrypt-v1:([a-f0-9]{32}):([a-f0-9]{128})$/);
  const salt = parts ? Buffer.from(parts[1], "hex") : dummySalt;
  const expected = parts ? Buffer.from(parts[2], "hex") : dummyHash;
  const actual = await deriveKey(password, salt);
  const valid = timingSafeEqual(expected, actual);
  return Boolean(parts) && valid;
}
