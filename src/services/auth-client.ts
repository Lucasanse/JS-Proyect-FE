// src/lib/auth-client.ts
import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import i18n from "../locales";

export const authClient = createAuthClient({
  baseURL: "http://localhost:3000",
  fetchOptions: {
    // El backend lo usa para mandar los mails en el idioma de la página
    onRequest: ({ headers }) => {
      headers.set("X-Idioma", (i18n.resolvedLanguage || "es").slice(0, 2));
    },
  },
  plugins: [
    inferAdditionalFields({
      user: {
        rol: { type: "string", input: false },
        idIdioma: { type: "number", required: false },
        cargo: { type: "string", required: false },
        direccion: { type: "string", required: false },
        telefono: { type: "string", required: false },
        habilitado: { type: "boolean", input: false },
      },
    }),
  ],
});

export const {
  signIn,
  signUp,
  signOut,
  useSession,
  sendVerificationEmail,
  requestPasswordReset,
  resetPassword,
} = authClient;
