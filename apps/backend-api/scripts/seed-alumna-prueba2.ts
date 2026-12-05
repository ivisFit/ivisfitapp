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

const ALUMNA_EMAIL = "alumna.prueba2@ivisfit.com";
const DEFAULT_PASSWORD = "Prueba123!";
const ALUMNA_NAME = "Alumna Prueba 2";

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

async function syncCredentialPassword(
  userId: string,
  email: string,
  password: string,
) {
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

async function ensureAuthUser(email: string, name: string, password: string) {
  const existing = await findAuthUserByEmail(email);
  if (existing) {
    const userId = authUserId(existing);
    await syncCredentialPassword(userId, email, password);
    console.log("Cuenta de acceso existente: contraseña sincronizada.");
    return;
  }

  await auth.api.signUpEmail({
    body: {
      email,
      password,
      name,
      rol: "alumna",
    },
  });

  const created = await findAuthUserByEmail(email);
  if (!created) {
    throw new Error("La cuenta no apareció en la base después del sign-up.");
  }

  await syncCredentialPassword(authUserId(created), email, password);
  console.log("Cuenta de acceso creada.");
}

async function main() {
  await connectDB();
  const password =
    process.env.SEED_ALUMNA2_PASSWORD?.trim() ||
    process.env.SEED_ALUMNA_PASSWORD?.trim() ||
    DEFAULT_PASSWORD;

  await ensureAuthUser(ALUMNA_EMAIL, ALUMNA_NAME, password);

  const alumna = await Usuario.findOneAndUpdate(
    { correo: ALUMNA_EMAIL },
    {
      $set: {
        nombre: ALUMNA_NAME,
        correo: ALUMNA_EMAIL,
        telefono: "099000002",
        rol: "alumna",
        estadoAdmision: "admitida",
        modoPlan: "ambos",
        soloAlimentacion: false,
        tutorialesVistos: true,
      },
      $setOnInsert: {
        fechaRegistro: new Date(),
      },
    },
    { upsert: true, new: true },
  );

  console.log(
    `Listo: ${alumna.nombre} (${ALUMNA_EMAIL}) admitida. Contraseña: ${password}`,
  );
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});