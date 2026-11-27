import { cn } from "@/components/ui";
import { sectionTitle, tag } from "./styles";

const row =
  "grid grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-center gap-[clamp(32px,6vw,88px)] border-b border-b-line py-[clamp(56px,8vw,104px)] max-[960px]:grid-cols-[1fr]";

const flipped = "order-2 max-[960px]:order-0";

const rowTitle = sectionTitle;

const rowText = "mt-[18px] max-w-[46ch] text-[16px] leading-[1.65] text-ink2";

// check-mark bullets, drawn with a mask so they take the accent colour
const rowList =
  "mx-0 mt-[22px] mb-0 grid list-none gap-[10px] p-0 text-[14.5px] text-ink2 *:flex *:gap-[10px] *:before:mt-1 *:before:size-[14px] *:before:flex-none *:before:bg-accent *:before:[mask:var(--check)_center/contain_no-repeat] *:before:content-['']";

const visHead =
  "flex justify-between border-b border-b-line2 pb-3 font-mono text-[12.5px] text-muted";

const treeRow = "flex justify-between border-b border-b-line py-[9px]";

const treeCount = "text-muted";

const tlRow =
  "grid grid-cols-[44px_1fr_auto] items-center gap-3 border-t border-t-line py-[15px] first:border-t-0 [&_small]:block [&_small]:text-[12.5px] [&_small]:text-muted";

const tlVer = "font-mono text-[13px] font-medium";

const tlLink = "text-[12.5px] font-medium text-accent";

const logRow =
  "grid grid-cols-[62px_1fr_auto] items-center gap-3 border-t border-t-line py-3 text-[13px]";

const logTime = "font-mono text-[12px] text-muted";

const logEnv = "font-mono text-[12px] text-muted not-italic";

/* dark security panel */

export function OrganizeRow() {
  return (
    <div className={row}>
      <div>
        <span className={cn(tag, "mb-[18px]")}>01 — ORGANIZE</span>
        <h2 className={rowTitle}>
          Environments and folders that match how you ship.
        </h2>
        <p className={rowText}>
          Every project starts with development, staging and production. Add
          your own, then group secrets into paths like{" "}
          <span className="font-mono">/stripe</span> or{" "}
          <span className="font-mono">/database</span> so each service only sees
          what it needs.
        </p>
        <ul className={rowList}>
          <li>Paste in an existing .env file to import it</li>
          <li>Export any environment back to .env in one click</li>
          <li>Comments on each secret so nobody has to ask what it’s for</li>
        </ul>
      </div>
      <div>
        <div className={visHead}>
          <span>payments-api</span>
          <span>3 environments</span>
        </div>
        <div className="py-1 font-mono text-[13px]">
          <div className={treeRow}>
            <span>development</span>
            <span className={treeCount}>12 secrets</span>
          </div>
          <div className={treeRow}>
            <span>staging</span>
            <span className={treeCount}>12 secrets</span>
          </div>
          <div className={treeRow}>
            <span>production</span>
            <span className={treeCount}>14 secrets</span>
          </div>
          <div className={cn(treeRow, "pl-[22px] text-ink2")}>
            <span>/stripe</span>
            <span className={treeCount}>3</span>
          </div>
          <div className={cn(treeRow, "pl-[22px] text-ink2")}>
            <span>/database</span>
            <span className={treeCount}>4</span>
          </div>
          <div className={cn(treeRow, "pl-11 text-muted")}>
            <span>/database/replica</span>
            <span className={treeCount}>2</span>
          </div>
          <div className={cn(treeRow, "pl-[22px] text-ink2")}>
            <span>/smtp</span>
            <span className={treeCount}>2</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HistoryRow() {
  return (
    <div className={row}>
      <div className={flipped}>
        <span className={cn(tag, "mb-[18px]")}>02 — HISTORY</span>
        <h2 className={rowTitle}>
          Every change is a version you can go back to.
        </h2>
        <p className={rowText}>
          Someone pasted the wrong key into production? Open the history, see
          who changed it and when, and restore the previous value. Restoring
          creates a new version, so the record is never rewritten.
        </p>
        <ul className={rowList}>
          <li>Rotate any secret to a freshly generated random value</li>
          <li>Values are only decrypted when someone chooses to reveal them</li>
        </ul>
      </div>
      <div>
        <div className={visHead}>
          <span>STRIPE_SECRET_KEY</span>
          <span>4 versions</span>
        </div>
        <div className="relative p-0">
          <div className={tlRow}>
            <b className={tlVer}>v4</b>
            <span>
              Rotated<small>lily@vaultly.dev</small>
            </span>
            <small>2 hr ago</small>
          </div>
          <div className={tlRow}>
            <b className={tlVer}>v3</b>
            <span>
              Updated<small>rose@vaultly.dev</small>
            </span>
            <span className={tlLink}>Restore</span>
          </div>
          <div className={tlRow}>
            <b className={tlVer}>v2</b>
            <span>
              Updated<small>lily@vaultly.dev</small>
            </span>
            <span className={tlLink}>Restore</span>
          </div>
          <div className={tlRow}>
            <b className={tlVer}>v1</b>
            <span>
              Created<small>lily@vaultly.dev</small>
            </span>
            <span className={tlLink}>Restore</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CliRow() {
  return (
    <div className={row} id="cli">
      <div>
        <span className={cn(tag, "mb-[18px]")}>03 — ACCESS</span>
        <h2 className={rowTitle}>
          One token for your pipeline. Nothing more than it needs.
        </h2>
        <p className={rowText}>
          Service tokens are limited to a single environment and path, read-only
          unless you say otherwise, and can expire. Use the CLI to inject
          secrets into a process, or call the API at runtime.
        </p>
        <ul className={rowList}>
          <li>Admin, developer and viewer roles for people</li>
          <li>Tokens are stored hashed and shown once</li>
          <li>Revoke a token and it stops working immediately</li>
        </ul>
      </div>
      <div className="overflow-x-auto border-l-2 border-l-accent py-1 pr-0 pl-6 font-mono [font-feature-settings:normal] text-[13px] leading-[1.85] whitespace-pre text-[#cfd3da] light:text-ink2">
        <span className="text-[#6b7b8f] light:text-muted">
          # inject secrets into any process
        </span>
        {"\n"}
        <span className="text-[#4fd39a] light:text-accent">$</span> vaultly run
        --path /stripe -- node server.js{"\n\n"}
        <span className="text-[#6b7b8f] light:text-muted">
          # or write a .env file
        </span>
        {"\n"}
        <span className="text-[#4fd39a] light:text-accent">$</span> vaultly pull{" "}
        {">"} .env{"\n\n"}
        <span className="text-[#6b7b8f] light:text-muted">
          # or call the API
        </span>
        {"\n"}
        <span className="text-[#4fd39a] light:text-accent">$</span> curl -H{" "}
        <span className="text-[#e5c07b] light:text-warn">
          "Authorization: Bearer $VAULTLY_TOKEN"
        </span>{" "}
        \{"\n"} https://vaultly.dev/api/v1/secrets
      </div>
    </div>
  );
}

export function AuditRow() {
  return (
    <div className={row}>
      <div className={flipped}>
        <span className={cn(tag, "mb-[18px]")}>04 — AUDIT</span>
        <h2 className={rowTitle}>A record of who touched what, and when.</h2>
        <p className={rowText}>
          Logins, reads, writes, exports and token use all produce an event.
          Events are published to Kafka and written by a separate consumer, so
          auditing never slows a request down.
        </p>
        <ul className={rowList}>
          <li>Filter by project, browse by time</li>
          <li>
            If Kafka is unreachable, events fall back to the database instead of
            being dropped
          </li>
        </ul>
      </div>
      <div>
        {/* the old ".log div" rule also styled this header row as a grid */}
        <div
          className={cn(
            visHead,
            "grid grid-cols-[62px_1fr_auto] items-center gap-3 py-3 text-[13px]",
          )}
        >
          <span>audit log</span>
          <span>live</span>
        </div>
        <div className={logRow}>
          <time className={logTime}>14:02:11</time>
          <span>
            lily@vaultly.dev <b>secret.update</b> /stripe/KEY
          </span>
          <em className={logEnv}>production</em>
        </div>
        <div className={logRow}>
          <time className={logTime}>14:01:48</time>
          <span>
            token:github-actions <b>secret.fetch</b> /
          </span>
          <em className={logEnv}>staging</em>
        </div>
        <div className={logRow}>
          <time className={logTime}>13:58:20</time>
          <span>
            rose@vaultly.dev <b>secret.read</b> /database/URL
          </span>
          <em className={logEnv}>development</em>
        </div>
        <div className={logRow}>
          <time className={logTime}>13:40:02</time>
          <span>
            lily@vaultly.dev <b>token.create</b> deploy-bot
          </span>
          <em className={logEnv}>production</em>
        </div>
        <div className={logRow}>
          <time className={logTime}>13:12:37</time>
          <span>
            rose@vaultly.dev <b>auth.login</b>
          </span>
          <em className={logEnv}>—</em>
        </div>
      </div>
    </div>
  );
}
