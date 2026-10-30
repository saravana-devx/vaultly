import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useDebouncedValue } from "@/lib/hooks";
import { ask, chip, copy } from "@/components/ui";
import {
  deleteSecret,
  exportSecrets,
  getSecretValue,
  listSecrets,
  rotateSecret,
  searchSecrets,
  secretsUrl,
} from "../api";
import { useRevealed } from "../hooks";
import type { Project, Secret, SecretSearchResult } from "../schemas";
import { alert } from "./styles";
import { SearchResults } from "./SearchResults";
import { SecretsToolbar } from "./SecretsToolbar";
import { SecretsTable } from "./SecretsTable";
import { SecretModal } from "./SecretModal";
import { ImportModal } from "./ImportModal";
import { History } from "./History";

export function Secrets({
  project,
  env,
  setEnv,
  canWrite,
}: {
  project: Project;
  env: string;
  setEnv: (slug: string) => void;
  canWrite: boolean;
}) {
  const pid = project.id;
  const gated =
    project.role !== "admin" &&
    !!project.environments.find((e) => e.slug === env)?.protected;
  const [path, setPath] = useState("/");
  const [edit, setEdit] = useState<Partial<Secret> | null>(null);
  const [hist, setHist] = useState<Secret | null>(null);
  const [importing, setImporting] = useState(false);
  const [tag, setTag] = useState("");
  const [allTags, setAllTags] = useState<string[]>([]);
  const [q, setQ] = useState("");

  const url = secretsUrl(pid, env, path, tag);
  const secrets = useQuery({
    queryKey: [url],
    queryFn: () => listSecrets(url),
    enabled: !!env,
    // keep showing the previous folder until the next one arrives
    placeholderData: keepPreviousData,
  });
  const data = secrets.data ?? null;
  const error = secrets.error?.message ?? "";
  const load = secrets.refetch;
  // moving to another folder, environment or tag hides every revealed value
  const { revealed, resolved, setRevealed, setResolved } = useRevealed(url);
  // the tag chips list every tag of the unfiltered folder
  useEffect(() => {
    if (secrets.data && !tag)
      setAllTags(
        [...new Set(secrets.data.secrets.flatMap((x) => x.tags || []))].sort(),
      );
  }, [secrets.data]);
  useEffect(() => {
    setTag("");
  }, [env, path]);
  // search across environments, 250 ms after typing stops
  const term = useDebouncedValue(q.trim(), 250);
  const search = useQuery({
    queryKey: [`/projects/${pid}/secrets/search`, term],
    queryFn: () => searchSecrets(pid, term),
    enabled: term.length >= 2,
  });
  const found =
    q.trim().length < 2 || term.length < 2
      ? null
      : (search.data ?? (search.isError ? [] : null));

  const reveal = async (s: Secret) => {
    if (revealed[s.id] !== undefined)
      return setRevealed((r) => {
        const n = { ...r };
        delete n[s.id];
        return n;
      });
    const d = await getSecretValue(pid, s.id);
    setRevealed((r) => ({ ...r, [s.id]: d.value }));
    setResolved((r) => ({ ...r, [s.id]: d.resolved }));
  };
  const copyVal = async (s: Secret) => {
    const d = await getSecretValue(pid, s.id);
    copy(d.value, "Copied to clipboard");
  };
  const del = async (s: Secret) => {
    if (
      await ask(
        gated
          ? `Request deletion of ${s.key}? It is removed once someone else approves.`
          : `Delete ${s.key}?`,
        { confirm: gated ? "Request deletion" : "Delete", danger: true },
      )
    ) {
      await deleteSecret(pid, s.id);
      load();
    }
  };
  const rotate = async (s: Secret) => {
    if (
      !(await ask(
        `Rotate ${s.key}? A new random value will replace the current one.`,
        { confirm: "Rotate" },
      ))
    )
      return;
    const d = await rotateSecret(pid, s.id);
    setRevealed((r) => ({ ...r, [s.id]: d.value }));
    load();
  };
  const exportEnv = async () => {
    const t = await exportSecrets(pid, env, path);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([t], { type: "text/plain" }));
    a.download = `${project.name}.${env}.env`;
    a.click();
  };
  const editSecret = async (s: Secret) => {
    const d = await getSecretValue(pid, s.id);
    setEdit({ ...s, value: d.value });
  };
  const jump = (r: SecretSearchResult) => {
    setQ("");
    setEnv(r.env);
    setPath(r.path);
  };

  const rows = data?.secrets || [];
  const folders = tag ? [] : data?.folders || [];
  const searching = q.trim().length >= 2;
  return (
    <>
      <SecretsToolbar
        project={project}
        env={env}
        setEnv={setEnv}
        path={path}
        setPath={setPath}
        q={q}
        setQ={setQ}
        canWrite={canWrite}
        gated={gated}
        onExport={exportEnv}
        onImport={() => setImporting(true)}
        onAdd={() => setEdit({ key: "", value: "", comment: "" })}
      />
      {error && <div className={alert}>{error}</div>}
      {!searching && allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pt-[2px] pb-3 text-[13px]">
          <span className="mr-1.5 text-muted">Tags</span>
          {allTags.map((t) => (
            <button
              key={t}
              className={chip({
                tone: tag === t ? "on" : undefined,
                clickable: true,
              })}
              onClick={() => setTag(tag === t ? "" : t)}
            >
              #{t}
            </button>
          ))}
        </div>
      )}
      {searching && <SearchResults found={found} q={q} onJump={jump} />}
      {!searching && data && (
        <SecretsTable
          path={path}
          setPath={setPath}
          tag={tag}
          folders={folders}
          rows={rows}
          revealed={revealed}
          resolved={resolved}
          canWrite={canWrite}
          gated={gated}
          onTag={setTag}
          onReveal={reveal}
          onCopy={copyVal}
          onEdit={editSecret}
          onHistory={setHist}
          onRotate={rotate}
          onDelete={del}
        />
      )}
      {edit && (
        <SecretModal
          pid={pid}
          env={env}
          path={path}
          initial={edit}
          gated={gated}
          onClose={() => setEdit(null)}
          onSaved={() => {
            setEdit(null);
            load();
          }}
        />
      )}
      {hist && (
        <History
          pid={pid}
          secret={hist}
          canWrite={canWrite && !gated}
          onClose={() => setHist(null)}
          onChanged={load}
        />
      )}
      {importing && (
        <ImportModal
          pid={pid}
          env={env}
          path={path}
          onClose={() => setImporting(false)}
          onDone={() => {
            setImporting(false);
            load();
          }}
        />
      )}
    </>
  );
}
