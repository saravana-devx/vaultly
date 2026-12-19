import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Icon, button, cn, input, pageHead, panel } from "@/components/ui";
import { scanText } from "../api";
import { Findings } from "../components/Findings";
import { MAX_CONTENT, byteLength, type ScanResult } from "../schemas";

const PASTED = "pasted text";
// The example key from the AWS documentation, and a made-up password.
const SAMPLE = `# made-up values
PORT=8080
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
DATABASE_URL=postgres://app:n0t-a-real-one@db.internal:5432/app
password=changeme123
`;

export default function Scanner() {
  const [name, setName] = useState(PASTED);
  const [content, setContent] = useState("");
  const [problem, setProblem] = useState("");
  const [shown, setShown] = useState<{
    name: string;
    result: ScanResult;
  } | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const scan = useMutation({
    mutationFn: (v: { name: string; content: string }) =>
      scanText(v.name, v.content),
    onSuccess: (result, v) => setShown({ name: v.name, result }),
  });

  // New text makes the old result wrong, so it goes away.
  const load = (text: string, from: string) => {
    setContent(text);
    setName(from);
    setShown(null);
    setProblem("");
    scan.reset();
  };
  const choose = async (file?: File) => {
    if (!file) return;
    if (file.size > MAX_CONTENT) {
      load("", PASTED);
      setProblem(
        `${file.name} is larger than 200 KB. Use vaultly-scan for it.`,
      );
      return;
    }
    const text = await file.text();
    if (text.includes("\0")) {
      load("", PASTED);
      setProblem(`${file.name} is not a text file.`);
      return;
    }
    load(text, file.name);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (byteLength(content) > MAX_CONTENT) {
      setProblem("Scan at most 200 KB at a time.");
      return;
    }
    scan.mutate({ name, content });
  };
  const error = problem || (scan.error?.message ?? "");

  return (
    <>
      <div className={pageHead}>
        <div>
          <h1>Leak scanner</h1>
          <p>
            Check a file for passwords, keys and tokens before you commit or
            share it.
          </p>
        </div>
      </div>
      <div className="grid max-w-[980px] gap-4">
        <form className={panel} onSubmit={submit}>
          <textarea
            className={input({
              kind: "textarea",
              className:
                "min-h-[220px] rounded-none border-0 px-5 py-4 font-mono! text-[13px] focus:[box-shadow:none] light:focus:[box-shadow:none]",
            })}
            aria-label="Text to scan"
            placeholder="Paste a .env file, a config file or some code…"
            spellCheck={false}
            autoComplete="off"
            value={content}
            onChange={(e) =>
              load(e.target.value, e.target.value ? name : PASTED)
            }
          />
          <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
            <button
              className={button({ variant: "primary" })}
              disabled={scan.isPending || !content}
            >
              <Icon name="search" size={14} />{" "}
              {scan.isPending ? "Scanning…" : "Scan"}
            </button>
            <button
              type="button"
              className={button()}
              onClick={() => picker.current?.click()}
            >
              <Icon name="upload" size={14} /> Choose file
            </button>
            <input
              ref={picker}
              type="file"
              className="hidden"
              aria-label="File to scan"
              onChange={(e) => {
                void choose(e.target.files?.[0]);
                e.target.value = ""; // so the same file can be chosen again
              }}
            />
            {content ? (
              <button
                type="button"
                className={button({ variant: "ghost" })}
                onClick={() => load("", PASTED)}
              >
                Clear
              </button>
            ) : (
              <button
                type="button"
                className={button({ variant: "ghost" })}
                onClick={() => load(SAMPLE, "sample.env")}
              >
                Try a sample
              </button>
            )}
            <span
              className={cn(
                "ml-auto text-[12.5px] text-muted max-[640px]:ml-0",
                !content && "hidden",
              )}
            >
              {name}
            </span>
          </div>
        </form>

        {error && !scan.isPending && (
          <div
            role="alert"
            className="rounded-[8px] bg-danger-soft px-3 py-2.5 text-[13.5px] text-danger"
          >
            {error}
          </div>
        )}
        {shown ? (
          <Findings {...shown} />
        ) : (
          <p className="px-1 text-[12.5px] leading-[1.6] text-muted">
            The text is checked on your Vaultly server and is not stored, logged
            or sent to an AI. Results show only the first characters of a match.
          </p>
        )}
      </div>
    </>
  );
}
