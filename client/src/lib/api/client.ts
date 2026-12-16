import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";
import { toast } from "@/components/ui";

// Every JSON response is { success, message, data }. api() returns `data`, and shows the
// server's message as a toast after a successful write (pass quiet: true to opt out).
// Access token lives in memory only; the refresh token is an httpOnly cookie.
let accessToken: string | null = null;
let refreshing: Promise<any> | null = null;

export interface ApiOptions {
  method?: string;
  body?: unknown;
  auth?: boolean;
  quiet?: boolean;
}

export const setToken = (t: string | null) => {
  accessToken = t;
};

// Step-up: sensitive routes (reveal, delete, export) answer 403 with "X-Step-Up: required" when the
// user has a passkey and hasn't re-verified in the last 5 minutes. api() then asks the registered
// handler (a dialog that runs the passkey prompt), stores the token it earns, and retries once.
// Several requests failing together share one prompt.
let stepUp: { token: string; until: number } | null = null;
let stepUpHandler: (() => Promise<boolean>) | null = null;
let stepping: Promise<boolean> | null = null;

export const rememberStepUp = (token: string, seconds: number) => {
  stepUp = { token, until: Date.now() + (seconds - 10) * 1000 };
};
export const setStepUpHandler = (fn: (() => Promise<boolean>) | null) => {
  stepUpHandler = fn;
};
const stepUpToken = () =>
  stepUp && stepUp.until > Date.now() ? stepUp.token : null;

// One axios instance. Every status resolves (the helpers below decide what is an error), responses
// stay raw text so JSON/non-JSON handling is ours, and cookies are sent same-origin only.
const http = axios.create({
  baseURL: "/api",
  validateStatus: () => true,
  responseType: "text",
  transformResponse: (d) => d,
});

async function send(config: AxiosRequestConfig): Promise<AxiosResponse<any>> {
  try {
    return await http.request(config);
  } catch {
    throw new TypeError("Failed to fetch");
  }
}

const isJson = (r: AxiosResponse) =>
  String(r.headers["content-type"] || "").includes("json");
const jsonOf = (r: AxiosResponse) => {
  try {
    return JSON.parse(r.data);
  } catch {
    return {};
  }
};

function raw(
  path: string,
  { method = "GET", body, auth = true }: ApiOptions = {},
) {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const su = auth && stepUpToken();
  if (su) headers["X-Step-Up"] = su;
  return send({
    url: path,
    method,
    headers,
    data: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function refreshSession() {
  refreshing ||= raw("/auth/refresh", { method: "POST", auth: false })
    .then((r): any => {
      if (r.status < 200 || r.status > 299) return null;
      const d = JSON.parse(r.data).data;
      accessToken = d.access_token;
      return d.user;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api(path: string, opts: ApiOptions = {}): Promise<any> {
  let r = await raw(path, opts);
  if (r.status === 401 && opts.auth !== false) {
    if (await refreshSession()) r = await raw(path, opts);
    else window.dispatchEvent(new Event("vaultly:logout"));
  }
  if (
    r.status === 403 &&
    r.headers["x-step-up"] === "required" &&
    stepUpHandler
  ) {
    stepUp = null;
    stepping ||= stepUpHandler().finally(() => {
      stepping = null;
    });
    if (await stepping) r = await raw(path, opts);
  }
  const ok = r.status >= 200 && r.status <= 299;
  if (r.status === 204) return null;
  if (!isJson(r)) {
    if (!ok) throw new ApiError(r.status, "Something went wrong");
    return r.data;
  }
  const body = JSON.parse(r.data);
  if (!ok) throw new ApiError(r.status, body.message || "Something went wrong");
  if (opts.method && opts.method !== "GET" && !opts.quiet && body.message)
    toast(body.message);
  return body.data ?? null;
}

export type MfaMethod = "passkey" | "totp" | "recovery_code";
export interface MfaChallenge {
  challenge: string;
  methods: MfaMethod[];
}

// A second-factor sign-in also returns a step-up token: no new prompt for the next 5 minutes.
function signedIn(d: any) {
  accessToken = d.access_token;
  if (d.step_up_token) rememberStepUp(d.step_up_token, 300);
  return d.user;
}

const post = (path: string, body: unknown) =>
  api(path, { method: "POST", body, auth: false, quiet: true });

export const authApi = {
  // Returns the user, or the challenge (and allowed methods) when a second factor is owed.
  login: async (
    email: string,
    password: string,
  ): Promise<{ user?: any; mfa?: MfaChallenge }> => {
    const d = await post("/auth/login", { email, password });
    if (d.mfa_required)
      return {
        mfa: { challenge: d.challenge, methods: d.methods ?? ["totp"] },
      };
    return { user: signedIn(d) };
  },
  loginMFA: async (challenge: string, code: string) =>
    signedIn(await post("/auth/login/mfa", { challenge, code })),
  loginRecovery: async (challenge: string, code: string) =>
    signedIn(await post("/auth/login/recovery", { challenge, code })),
  passkeyOptions: (challenge: string) =>
    post("/auth/login/passkey/begin", { challenge }),
  loginPasskey: async (challenge: string, credential: unknown) =>
    signedIn(
      await post("/auth/login/passkey/finish", { challenge, credential }),
    ),
  register: async (body: object) => {
    const d = await api("/auth/register", {
      method: "POST",
      body,
      auth: false,
      quiet: true,
    });
    accessToken = d.access_token;
    return d.user;
  },
  logout: async () => {
    await api("/auth/logout", {
      method: "POST",
      auth: false,
      quiet: true,
    }).catch(() => {});
    accessToken = null;
    stepUp = null;
  },
};

async function authed(config: AxiosRequestConfig) {
  const go = () =>
    send({
      ...config,
      headers: {
        ...(config.headers as Record<string, string>),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(stepUpToken() ? { "X-Step-Up": stepUpToken()! } : {}),
      },
    });
  let r = await go();
  if (r.status === 401 && (await refreshSession())) r = await go();
  return r;
}

export async function apiBlob(path: string, body: unknown) {
  const r = await authed({
    url: path,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: JSON.stringify(body),
    responseType: "blob",
  });
  if (r.status < 200 || r.status > 299) {
    const msg = await new Response(r.data).json().catch(() => ({}));
    throw new ApiError(r.status, msg.message || "Something went wrong");
  }
  return r.data as Blob;
}

export async function apiForm(path: string, form: FormData) {
  const r = await authed({ url: path, method: "POST", data: form });
  const d = jsonOf(r);
  if (r.status < 200 || r.status > 299)
    throw new ApiError(r.status, d.message || "Something went wrong");
  return d.data ?? null;
}
