// Passkey (WebAuthn) helpers.
//
// The browser API speaks ArrayBuffers; the server speaks JSON where every binary field (challenge,
// user id, credential ids, signatures) is a base64url string: base64 with "-" and "_" in place of
// "+" and "/", and no "=" padding. These functions convert in both directions so the rest of the app
// only ever sees plain JSON.

export const passkeysSupported = () =>
  typeof window !== "undefined" &&
  !!window.PublicKeyCredential &&
  !!navigator.credentials;

export function base64urlToBuffer(s: string): ArrayBuffer {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

export function bufferToBase64url(buf: ArrayBuffer | ArrayBufferView): string {
  const bytes =
    buf instanceof ArrayBuffer
      ? new Uint8Array(buf)
      : new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

type Json = Record<string, any>;

const descriptors = (list?: Json[]) =>
  list?.map((d) => ({ ...d, id: base64urlToBuffer(d.id) })) as
    PublicKeyCredentialDescriptor[] | undefined;

/** Server begin-registration options ({ publicKey }) → what navigator.credentials.create() takes. */
export function creationOptions(o: Json): PublicKeyCredentialCreationOptions {
  const pk = o.publicKey ?? o;
  return {
    ...pk,
    challenge: base64urlToBuffer(pk.challenge),
    user: { ...pk.user, id: base64urlToBuffer(pk.user.id) },
    excludeCredentials: descriptors(pk.excludeCredentials),
  };
}

/** Server begin-login options ({ publicKey }) → what navigator.credentials.get() takes. */
export function requestOptions(o: Json): PublicKeyCredentialRequestOptions {
  const pk = o.publicKey ?? o;
  return {
    ...pk,
    challenge: base64urlToBuffer(pk.challenge),
    allowCredentials: descriptors(pk.allowCredentials),
  };
}

function registrationJSON(c: PublicKeyCredential) {
  const r = c.response as AuthenticatorAttestationResponse;
  return {
    id: c.id,
    rawId: bufferToBase64url(c.rawId),
    type: c.type,
    authenticatorAttachment: c.authenticatorAttachment ?? undefined,
    clientExtensionResults: c.getClientExtensionResults(),
    response: {
      clientDataJSON: bufferToBase64url(r.clientDataJSON),
      attestationObject: bufferToBase64url(r.attestationObject),
      transports: r.getTransports?.() ?? [],
    },
  };
}

function assertionJSON(c: PublicKeyCredential) {
  const r = c.response as AuthenticatorAssertionResponse;
  return {
    id: c.id,
    rawId: bufferToBase64url(c.rawId),
    type: c.type,
    authenticatorAttachment: c.authenticatorAttachment ?? undefined,
    clientExtensionResults: c.getClientExtensionResults(),
    response: {
      clientDataJSON: bufferToBase64url(r.clientDataJSON),
      authenticatorData: bufferToBase64url(r.authenticatorData),
      signature: bufferToBase64url(r.signature),
      userHandle: r.userHandle ? bufferToBase64url(r.userHandle) : undefined,
    },
  };
}

/** Shows the browser's "create a passkey" prompt and returns the result as JSON for the server. */
export async function createPasskey(options: Json) {
  if (!passkeysSupported()) throw new Error(passkeyError(null));
  try {
    const c = await navigator.credentials.create({
      publicKey: creationOptions(options),
    });
    if (!c) throw new Error("No passkey was created.");
    return registrationJSON(c as PublicKeyCredential);
  } catch (e) {
    throw new Error(passkeyError(e, "create"));
  }
}

/** Shows the browser's "use your passkey" prompt (fingerprint, face or PIN) and returns JSON. */
export async function getPasskey(options: Json) {
  if (!passkeysSupported()) throw new Error(passkeyError(null));
  try {
    const c = await navigator.credentials.get({
      publicKey: requestOptions(options),
    });
    if (!c) throw new Error("No passkey was used.");
    return assertionJSON(c as PublicKeyCredential);
  } catch (e) {
    throw new Error(passkeyError(e, "get"));
  }
}

/** Turns the browser's terse DOMException into a sentence a person can act on. */
export function passkeyError(e: unknown, op: "create" | "get" = "get") {
  if (!passkeysSupported())
    return "This browser does not support passkeys. Try a current Chrome, Safari, Edge or Firefox.";
  const name = e instanceof DOMException ? e.name : "";
  switch (name) {
    case "NotAllowedError":
      return "The passkey prompt was closed or timed out. Try again.";
    case "AbortError":
      return "The passkey request was cancelled. Try again.";
    case "InvalidStateError":
      return op === "create"
        ? "This device already has a passkey for your account. Use a different device or security key."
        : "This passkey can't be used here. Try another one.";
    case "SecurityError":
      return "Passkeys are not allowed on this address. Open Vaultly on its configured domain (WEBAUTHN_RP_ID).";
    case "NotSupportedError":
      return "This device can't create a passkey with the security Vaultly needs.";
    case "ConstraintError":
      return "This device can't verify you. Set up a fingerprint, face unlock or device PIN first.";
  }
  return e instanceof Error && e.message
    ? e.message
    : "Something went wrong with the passkey. Try again.";
}

/** A starting name for a new passkey, like "Chrome on macOS". */
export function guessDeviceName() {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Firefox\//.test(ua)
      ? "Firefox"
      : /Chrome\//.test(ua)
        ? "Chrome"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}
