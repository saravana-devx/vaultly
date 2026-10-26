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

// One axios instance. Every status resolves (the helpers below decide what is an error), responses
// stay raw text so JSON/non-JSON handling is ours, and cookies are sent same-origin only.
const http = axios.create({
  baseURL: "/api",
  withCredentials: true,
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

export const authApi = {
  // Returns the user, or { challenge } when the account has two-factor sign-in on.
  login: async (email: string, password: string) => {
    const d = await api("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
      quiet: true,
    });
    if (d.mfa_required) return { challenge: d.challenge as string };
    accessToken = d.access_token;
    return { user: d.user };
  },
  loginMFA: async (challenge: string, code: string) => {
    const d = await api("/auth/login/mfa", {
      method: "POST",
      body: { challenge, code },
      auth: false,
      quiet: true,
    });
    accessToken = d.access_token;
    return d.user;
  },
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
  },
};

async function authed(config: AxiosRequestConfig) {
  const go = () =>
    send({
      ...config,
      headers: {
        ...(config.headers as Record<string, string>),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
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
