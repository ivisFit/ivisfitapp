import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hashPassword } from "better-auth/crypto";
import { auth, getDb } from "@ivisfit/auth";
import { Usuario, connectDB } from "@ivisfit/database";

const envPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.env",
);

dotenv.config({ path: envPath });

const PROFE_EMAIL = (
  process.env.SEED_PROFE_EMAIL?.trim() || "gassjau@gmail.com"
).toLowerCase();
const PROFE_PASSWORD =
  process.env.SEED_PROFE_PASSWORD?.trim() || "Gaston-12345";
const PROFE_NAME = process.env.SEED_PROFE_NAME?.trim() || "Gaston Jaurena";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function findAuthUserByEmail(email: string) {
  const db = getDb();
  const normalized = email.toLowerCase();
  const byRegex = await db.collection("user").findOne({
    email: {
      $regex: new RegExp(`^${escapeRegex(normalized)}$`, "i"),
    },
  });
  if (byRegex) return byRegex;
  return db.collection("user").findOne({ email: normalized });
}

function authUserId(user: { id?: string; _id?: unknown }): string {
  if (typeof user.id === "string" && user.id.length > 0) return user.id;
  return String(user._id);
}

async function syncCredentialPassword(userId: string, email: string, password: string) {
  const db = getDb();
  const hashed = await hashPassword(password);
  const account = await db.collection("account").findOne({
    userId,
    providerId: "credential",
  });

  if (account) {
    await db.collection("account").updateOne(
      { _id: account._id },
      { $set: { password: hashed, updatedAt: new Date() } },
    );
    return;
  }

  await db.collection("account").insertOne({
    userId,
    providerId: "credential",
    accountId: email,
    password: hashed,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

async function ensureAuthUser(password: string) {
  const existing = await findAuthUserByEmail(PROFE_EMAIL);
  if (existing) {
    const userId = authUserId(existing);
    const db = getDb();
    await db.collection("user").updateOne(
      { _id: existing._id },
      {
        $set: {
          rol: "profe",
          name: PROFE_NAME,
          email: PROFE_EMAIL,
          updatedAt: new Date(),
        },
      },
    );
    await syncCredentialPassword(userId, PROFE_EMAIL, password);
    console.log("Cuenta de acceso existente: rol profe y contraseña sincronizados.");
    return;
  }

  await auth.api.signUpEmail({
    body: {
      email: PROFE_EMAIL,
      password,
      name: PROFE_NAME,
      rol: "profe",
    },
  });

  const created = await findAuthUserByEmail(PROFE_EMAIL);
  if (!created) {
    throw new Error("La cuenta no apareció en la base después del sign-up.");
  }

  await syncCredentialPassword(authUserId(created), PROFE_EMAIL, password);
  console.log("Cuenta de acceso profe creada.");
}

async function main() {
  const mongoUri = process.env.MONGODB_URI ?? "";
  if (!mongoUri.includes("localhost") && !mongoUri.includes("127.0.0.1")) {
    console.error(
      "Abortado: este seed es solo para Mongo local. MONGODB_URI debe apuntar a localhost.",
    );
    process.exit(1);
  }

  await connectDB();
  await ensureAuthUser(PROFE_PASSWORD);

  const profe = await Usuario.findOneAndUpdate(
    { correo: PROFE_EMAIL },
    {
      $set: {
        nombre: PROFE_NAME,
        correo: PROFE_EMAIL,
        rol: "profe",
        tutorialesVistos: true,
        onboarding: { completado: true, version: 1 },
      },
      $setOnInsert: {
        fechaRegistro: new Date(),
      },
    },
    { upsert: true, new: true },
  );

  console.log(`Listo: ${profe.nombre} (${PROFE_EMAIL}) — rol profe.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});