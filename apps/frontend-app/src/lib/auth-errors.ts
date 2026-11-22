export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase();
}

const API_DOWN_MESSAGE =
  "No se pudo conectar con el servidor. Intentá de nuevo en unos minutos.";

export function emailDomainLoginHint(email: string): string | null {
  const normalized = normalizeAuthEmail(email);
  if (/@msfit\./i.test(normalized)) {
    return "¿Quisiste decir @ivisfit.com? La cuenta de prueba es alumna.prueba@ivisfit.com.";
  }
  return null;
}

type SignInErrorOptions = {
  email?: string;
  status?: number;
  code?: string;
};

function appendEmailHint(message: string, email?: string): string {
  const hint = email ? emailDomainLoginHint(email) : null;
  if (!hint || message.includes("@ivisfit.com")) return message;
  return `${message} ${hint}`;
}

function isApiConnectivityFailure(
  message: string,
  options?: SignInErrorOptions,
): boolean {
  if (options?.status === 502 || options?.status === 503) return true;
  if (options?.code === "API_UNREACHABLE") return true;

  const normalized = message.toLowerCase();
  return (
    normalized.includes("failed to fetch") ||
    normalized.includes("fetch failed") ||
    normalized.includes("networkerror") ||
    normalized.includes("no se pudo conectar con el servidor") ||
    normalized.includes("api_unreachable") ||
    normalized.includes("load failed")
  );
}

export function mapSignInErrorMessage(
  message?: string | null,
  options?: SignInErrorOptions,
): string {
  const trimmed = message?.trim() ?? "";
  const normalized = trimmed.toLowerCase();

  if (isApiConnectivityFailure(trimmed, options)) {
    return API_DOWN_MESSAGE;
  }

  if (
    normalized.includes("invalid email or password") ||
    normalized.includes("invalid password")
  ) {
    return appendEmailHint(
      "Email o contraseña incorrectos. Si olvidaste la contraseña, usá «¿Olvidaste tu contraseña?». Si tenés 2FA activo, después de la contraseña correcta te pedirá el código por email.",
      options?.email,
    );
  }

  if (normalized.includes("email not verified")) {
    return "Tu email todavía no está verificado. Revisá tu bandeja de entrada.";
  }

  if (normalized.includes("missing or null origin")) {
    return "No se pudo validar el origen de la solicitud. Recargá la página e intentá de nuevo.";
  }

  const fallback = trimmed || "No se pudo iniciar sesión";
  return appendEmailHint(fallback, options?.email);
}

export function mapTwoFactorErrorMessage(message?: string | null): string {
  const normalized = message?.trim().toLowerCase() ?? "";

  if (normalized.includes("invalid two factor cookie")) {
    return "La verificación expiró o la sesión de 2FA no es válida. Volvé a iniciar sesión con tu email y contraseña.";
  }

  if (
    normalized.includes("otp has expired") ||
    normalized.includes("too many attempts")
  ) {
    return "El código expiró o hubo demasiados intentos. Pedí un código nuevo.";
  }

  if (normalized.includes("invalid code")) {
    return "Código incorrecto. Revisá el email e intentá de nuevo.";
  }

  return message?.trim() || "No se pudo verificar el código";
}
