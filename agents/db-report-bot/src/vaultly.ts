import { AGENT_NAME, SECRETS, listed } from "./config.ts";
import type { Redactor } from "./log.ts";

export class VaultlyError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request(
  base: string,
  method: string,
  path: string,
  bearer?: string,
  body?: unknown,
): Promise<any> {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: {
      ...(bearer && { Authorization: `Bearer ${bearer}` }),
      ...(body !== undefined && { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new VaultlyError(
      res.status,
      json.message ?? `Vaultly answered ${res.status}`,
    );
  return json.data;
}

/** The human's signed-in session: it approves requests. The graph and the model never get it. */
export class HumanSession {
  #token: string;

  private constructor(
    readonly base: string,
    token: string,
  ) {
    this.#token = token;
  }

  static async login(
    base: string,
    email: string,
    password: string,
    askCode: () => Promise<string>,
    redactor?: Redactor,
  ) {
    redactor?.add(password);
    let d = await request(base, "POST", "/auth/login", undefined, {
      email,
      password,
    });
    if (d.mfa_required)
      d = await request(base, "POST", "/auth/login/mfa", undefined, {
        challenge: d.challenge,
        code: await askCode(),
      });
    redactor?.add(d.access_token);
    return new HumanSession(base, d.access_token);
  }

  call(method: string, path: string, body?: unknown) {
    return request(this.base, method, path, this.#token, body);
  }

  async projectId(name: string): Promise<string> {
    for (const org of await this.call("GET", "/orgs")) {
      const projects = await this.call("GET", `/orgs/${org.id}/projects`);
      const found = projects?.find((p: any) => p.name === name);
      if (found) return found.id;
    }
    throw new VaultlyError(404, `Project ${name} not found`);
  }

  /** Finds a secret's id. Listings never contain values. */
  async secretId(name: string): Promise<string> {
    const at = listed(SECRETS, name);
    if (!at) throw new VaultlyError(404, `${name} is not on the allowlist`);
    const pid = await this.projectId(at.project);
    const query = new URLSearchParams({ env: at.environment, path: at.path });
    const list = await this.call("GET", `/projects/${pid}/secrets?${query}`);
    const found = list.secrets.find((s: any) => s.key === name);
    if (!found) throw new VaultlyError(404, `Secret ${name} not found`);
    return found.id;
  }
}

/** A token and what it is for. Pass it straight to CredentialBroker.accept and nowhere else. */
export interface Grant {
  token: string;
  environment: string;
  // one of the two: a stored secret, or a dynamic one, which makes a login for this use only
  secretId?: string;
  dynamicId?: string;
}

export interface Attempt {
  refused: boolean;
  detail: string;
}

/** Creates a single-use token as the human. Call it only after the human said yes. */
export async function issueToken(
  session: HumanSession,
  secretName: string,
  reason: string,
): Promise<Grant> {
  const at = listed(SECRETS, secretName);
  if (!at) throw new VaultlyError(403, `${secretName} is not on the allowlist`);
  const secretId = await session.secretId(secretName);
  const { token } = await session.call("POST", "/agent-tokens", {
    agent_name: AGENT_NAME,
    secret_id: secretId,
    environment: at.environment,
    reason,
  });
  return { token, secretId, environment: at.environment };
}

/**
 * The one place that holds agent tokens and secret values. Both stay in private fields or local
 * variables: callers learn whether access was granted, and what their callback returned.
 */
export class CredentialBroker {
  #grants = new Map<string, Grant>();
  #spent: Grant | undefined;
  #deletedLogin: string | undefined;

  constructor(
    private base: string,
    private redactor: Redactor,
    // only for the demo, which tries the spent token and the deleted login again
    private keepSpent = false,
  ) {}

  accept(secretName: string, grant: Grant) {
    this.redactor.add(grant.token);
    this.#grants.set(secretName, grant);
  }

  has(secretName: string) {
    return this.#grants.has(secretName);
  }

  /**
   * Spends the token, lends the secret to `use`, and returns only what `use` returns. A login made
   * for this use is deleted as soon as `use` is finished, also when it fails.
   */
  async withSecret<T>(
    secretName: string,
    use: (value: string) => Promise<T>,
  ): Promise<{ result: T; loginDeleted: boolean }> {
    const grant = this.#grants.get(secretName);
    if (!grant) throw new VaultlyError(403, `No access to ${secretName}`);
    this.#grants.delete(secretName); // single use, whatever happens next
    if (this.keepSpent) this.#spent = grant;
    const { value, temporary } = await this.#redeem(grant);
    this.redactor.add(value);
    let loginDeleted = false;
    let result: T;
    try {
      result = await use(value);
    } finally {
      if (temporary) loginDeleted = await this.#deleteLogin(grant);
      if (loginDeleted && this.keepSpent) this.#deletedLogin = value;
    }
    return { result, loginDeleted };
  }

  #redeem(g: Grant): Promise<{ value: string; temporary?: boolean }> {
    const query = new URLSearchParams({
      ...(g.dynamicId
        ? { dynamic_id: g.dynamicId }
        : { secret_id: g.secretId ?? "" }),
      environment: g.environment,
    });
    return request(this.base, "GET", `/agent/secret?${query}`, g.token);
  }

  // If this fails, Vaultly deletes the login itself when it expires, within about a minute.
  async #deleteLogin(g: Grant): Promise<boolean> {
    try {
      return (await request(this.base, "POST", "/agent/done", g.token)).ended;
    } catch {
      return false;
    }
  }

  /**
   * Demo only: does what a thief would do with a copy of everything this class held. `logsIn` tries a
   * connection string and says whether the database let it in.
   */
  async replaySpent(
    logsIn: (url: string) => Promise<boolean>,
  ): Promise<{ token: Attempt; login?: Attempt }> {
    if (!this.#spent) throw new Error("no spent token to replay");
    let token: Attempt = {
      refused: false,
      detail: "Vaultly accepted a used token",
    };
    try {
      await this.#redeem(this.#spent);
    } catch (e) {
      if (!(e instanceof VaultlyError)) throw e;
      token = { refused: true, detail: `${e.status} ${e.message}` };
    }
    if (!this.#deletedLogin) return { token };
    const inside = await logsIn(this.#deletedLogin);
    return {
      token,
      login: {
        refused: !inside,
        detail: inside
          ? "The database let the old login in"
          : "The database does not know this login any more",
      },
    };
  }
}
