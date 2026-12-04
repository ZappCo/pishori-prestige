import { createRemoteJWKSet, jwtVerify } from "jose";

const FIREBASE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com")
);

export interface VerifiedGoogleIdentity {
  googleUid: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}

export async function verifyFirebaseGoogleIdToken(idToken: string): Promise<VerifiedGoogleIdentity> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) {
    throw new Error("Firebase project ID is not configured on the server.");
  }

  const { payload } = await jwtVerify(idToken, FIREBASE_JWKS, {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });

  if (!payload.sub || typeof payload.email !== "string") {
    throw new Error("Google token missing required subject or email claims.");
  }

  if (payload.email_verified === false) {
    throw new Error("Please verify your Google email address before continuing.");
  }

  return {
    googleUid: payload.sub,
    email: payload.email,
    name: typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : payload.email.split("@")[0],
    avatarUrl: typeof payload.picture === "string" ? payload.picture : null,
  };
}
