import { sectionTitle, wrap } from "./styles";

const faqItem =
  "group border-t border-t-line py-5 last:border-b last:border-b-line";

const faqQ =
  "flex cursor-pointer [list-style:none] justify-between gap-5 text-[16px] font-medium after:text-[20px] after:leading-none after:text-muted after:content-['+'] group-open:after:content-['–'] [&::-webkit-details-marker]:hidden";

const faqA = "mt-3 max-w-[60ch] text-ink2";

export function Faq() {
  return (
    <div className={wrap}>
      <section
        className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-[clamp(32px,6vw,88px)] py-[clamp(56px,8vw,104px)] max-[960px]:grid-cols-[1fr]"
        id="faq"
      >
        <h2 className={sectionTitle}>Questions, answered.</h2>
        <div>
          <details className={faqItem}>
            <summary className={faqQ}>Where does the root key live?</summary>
            <p className={faqA}>
              In OpenBao, a separate key service. Vaultly asks it to wrap and
              unwrap each project’s key, and the root key never leaves it. For
              simple setups a local key from the environment is also supported.
            </p>
          </details>
          <details className={faqItem}>
            <summary className={faqQ}>
              Can I use it for real production secrets?
            </summary>
            <p className={faqA}>
              The hosted workspace is a free demo, so please don’t put real
              production secrets in it yet. If you need that, self-host it: you
              keep the data, the keys and the server.
            </p>
          </details>
          <details className={faqItem}>
            <summary className={faqQ}>How do I self-host it?</summary>
            <p className={faqA}>
              Clone the repository and run{" "}
              <span className="font-mono">make up</span> (or{" "}
              <span className="font-mono">docker compose up -d</span>). The
              runbook in the repository covers a single-server setup with
              automatic HTTPS and backups.
            </p>
          </details>
          <details className={faqItem}>
            <summary className={faqQ}>Why is Kafka involved?</summary>
            <p className={faqA}>
              Audit events are published to a topic and persisted by a consumer
              group, so they stay ordered per workspace and writing them never
              sits in the request path. If the broker is down, events are
              written straight to Postgres.
            </p>
          </details>
          <details className={faqItem}>
            <summary className={faqQ}>
              Can I bring my existing .env files?
            </summary>
            <p className={faqA}>
              Yes. Paste the contents into the import dialog and pick an
              environment and path. Quoted values, comments and export prefixes
              are handled.
            </p>
          </details>
          <details className={faqItem}>
            <summary className={faqQ}>Does it support SSO?</summary>
            <p className={faqA}>
              Not yet. Sign-in is email and password, with role-based access
              inside each workspace.
            </p>
          </details>
        </div>
      </section>
    </div>
  );
}
