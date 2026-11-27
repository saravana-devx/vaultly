import { key, wrap } from "./styles";

const keyNum = "col-[1] row-[1/span_2] text-[#4fd39a] light:text-[#1bd488]";

const keyName =
  "col-[2] row-[1] text-[14px] font-medium text-[#f2f3f5] light:text-[#fbfcfc]";

const keyText =
  "col-[2] row-[2] font-sans text-[13.5px] leading-[1.55] text-[#8b909a] light:text-[#b2c9c5]";

const fact =
  "grid grid-cols-[140px_minmax(0,1fr)] items-baseline gap-5 border-t border-[#272a30] py-4 text-[14px] last:border-b light:border-[rgba(251,252,252,0.16)] [&>b]:font-medium [&>b]:text-[#f2f3f5] light:[&>b]:text-[#fbfcfc] [&>span]:text-left [&>span]:leading-[1.5] [&>span]:text-[#8b909a] light:[&>span]:text-[#b2c9c5]";

/* hosting columns */

export function Security({ start }: { start: string }) {
  return (
    <section
      className="border-y border-y-line bg-bg2 py-[clamp(64px,9vw,120px)] text-[#e8e9ec] light:border-deep light:bg-deep"
      id="security"
    >
      <div className={wrap}>
        <h2 className="max-w-[18ch] text-[clamp(34px,5vw,60px)] leading-[1.02] font-bold tracking-[-0.02em] light:text-[#fbfcfc]">
          If someone gets your database, they get ciphertext.
        </h2>
        <p className="mt-5 max-w-[52ch] text-[16.5px] text-[#9ba0aa] light:text-[#b2c9c5]">
          Secrets use envelope encryption. The key that unlocks everything never
          sits next to the data it protects.
        </p>
        <div className="mt-16 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[clamp(32px,6vw,96px)] max-[960px]:grid-cols-[1fr]">
          <div className="font-mono text-[13px]">
            <div className={key}>
              <span className={keyNum}>01</span>
              <b className={keyName}>Root key</b>
              <span className={keyText}>
                Held by OpenBao, a separate key service, and never written to
                the database. It only wraps and unwraps project keys.
              </span>
            </div>
            <div className={key}>
              <span className={keyNum}>02</span>
              <b className={keyName}>Project key</b>
              <span className={keyText}>
                A random 256-bit key per project, stored only in wrapped
                (encrypted) form.
              </span>
            </div>
            <div className={key}>
              <span className={keyNum}>03</span>
              <b className={keyName}>Secret value</b>
              <span className={keyText}>
                Sealed with AES-256-GCM and bound to its project, so ciphertext
                can’t be moved between projects.
              </span>
            </div>
          </div>
          <div className="grid [align-content:start] gap-0">
            <div className={fact}>
              <b>Passwords</b>
              <span>bcrypt, cost 12</span>
            </div>
            <div className={fact}>
              <b>Sessions</b>
              <span>
                15-minute access token, rotating refresh token in an httpOnly
                cookie
              </span>
            </div>
            <div className={fact}>
              <b>Service tokens</b>
              <span>SHA-256 hashed at rest, shown once</span>
            </div>
            <div className={fact}>
              <b>Sign-in</b>
              <span>Rate limited per IP</span>
            </div>
            <div className={fact}>
              <b>Personal data</b>
              <span>Emails and names are encrypted too</span>
            </div>
            <div className={fact}>
              <b>Reads</b>
              <span>Every reveal and export is audited</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
