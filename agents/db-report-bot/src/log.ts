const MASK = "[redacted]";
// Anything shaped like a Vaultly credential, even one this process was never told about.
const TOKEN_SHAPE = /v(?:at|st|pt|in)_[A-Za-z0-9_-]{20,}/g;

/**
 * The second line of defence. Credentials should never reach a log call; if one ever does, it is
 * masked and counted. The tests require the count to stay at zero.
 */
export class Redactor {
  #values = new Set<string>();
  hits = 0;

  add(value: string) {
    if (value.length >= 6) this.#values.add(value);
    try {
      const { password } = new URL(value); // a connection URL also leaks through its password
      if (password.length >= 6)
        this.#values.add(password).add(decodeURIComponent(password));
    } catch {
      /* not a URL */
    }
  }

  clean(text: string): string {
    let out = text.replace(TOKEN_SHAPE, MASK);
    for (const v of this.#values) out = out.replaceAll(v, MASK);
    if (out !== text) this.hits++;
    return out;
  }
}

/** Writes one JSON line per event. */
export class Logger {
  constructor(
    private write: (line: string) => void,
    private redactor: Redactor,
  ) {}

  event(event: string, details: Record<string, unknown> = {}) {
    const line = JSON.stringify(
      { at: new Date().toISOString(), event, ...details },
      (_, v) => (typeof v === "string" ? this.redactor.clean(v) : v),
    );
    this.write(line + "\n");
  }
}
