import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function keyBytes() {
  const raw=process.env.WAVE_CREDENTIALS_ENCRYPTION_KEY;
  if(!raw) throw new Error("WAVE_CREDENTIALS_ENCRYPTION_KEY is not configured.");
  const key=Buffer.from(raw,"base64");
  if(key.length!==32) throw new Error("Wave credential encryption key must be a base64-encoded 32-byte key.");
  return key;
}

export function encryptSecret(value:string) {
  const iv=randomBytes(12);const cipher=createCipheriv("aes-256-gcm",keyBytes(),iv);
  const ciphertext=Buffer.concat([cipher.update(value,"utf8"),cipher.final()]);
  return [iv.toString("base64"),cipher.getAuthTag().toString("base64"),ciphertext.toString("base64")].join(".");
}

export function decryptSecret(value:string) {
  const [iv,tag,data]=value.split(".");
  if(!iv||!tag||!data) throw new Error("Encrypted secret is malformed.");
  const decipher=createDecipheriv("aes-256-gcm",keyBytes(),Buffer.from(iv,"base64"));
  decipher.setAuthTag(Buffer.from(tag,"base64"));
  return Buffer.concat([decipher.update(Buffer.from(data,"base64")),decipher.final()]).toString("utf8");
}