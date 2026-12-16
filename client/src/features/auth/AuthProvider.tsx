import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { Org, User } from "@/lib/types";
import { authApi, refreshSession, type MfaChallenge } from "@/lib/api";
import { listOrgs } from "./api";
import type { RegisterInput } from "./schemas";
import { queryClient } from "@/lib/query";

export interface AuthValue {
  user: User | null;
  orgs: Org[];
  loading: boolean;
  orgId: string | null;
  org: Org | undefined;
  switchOrg: (id: string) => void;
  reloadOrgs: () => Promise<Org[]>;
  /** Resolves to the challenge (and allowed methods) when a second factor is still needed. */
  login: (email: string, password: string) => Promise<MfaChallenge | null>;
  loginMFA: (challenge: string, code: string) => Promise<void>;
  loginRecovery: (challenge: string, code: string) => Promise<void>;
  /** credential is navigator.credentials.get()'s result as JSON (see lib/webauthn). */
  loginPasskey: (challenge: string, credential: unknown) => Promise<void>;
  register: (body: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);
export const useAuth = () => useContext(Ctx) as AuthValue;

export function AuthProvider({ children }: { children?: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [orgId, setOrgId] = useState<string | null>(() =>
    localStorage.getItem("vaultly_org"),
  );
  const [loading, setLoading] = useState(true);

  const loadOrgs = useCallback(async () => {
    const list: Org[] = await listOrgs();
    setOrgs(list);
    setOrgId((cur): string | null => {
      const id = list.find((o) => o.id === cur)?.id || list[0]?.id || null;
      if (id) localStorage.setItem("vaultly_org", id);
      return id;
    });
    return list;
  }, []);

  const start = useCallback(
    async (u: User) => {
      setUser(u);
      await loadOrgs();
    },
    [loadOrgs],
  );

  useEffect(() => {
    refreshSession()
      .then((u) => (u ? start(u) : null))
      .finally(() => setLoading(false));
    const onLogout = () => {
      queryClient.clear();
      setUser(null);
      setOrgs([]);
    };
    window.addEventListener("vaultly:logout", onLogout);
    return () => window.removeEventListener("vaultly:logout", onLogout);
  }, [start]);

  const value = {
    user,
    orgs,
    loading,
    orgId,
    org: orgs.find((o) => o.id === orgId),
    switchOrg: (id: string) => {
      localStorage.setItem("vaultly_org", id);
      setOrgId(id);
    },
    reloadOrgs: loadOrgs,
    login: async (e: string, p: string) => {
      const r = await authApi.login(e, p);
      if (r.mfa) return r.mfa;
      await start(r.user);
      return null;
    },
    loginMFA: async (ch: string, code: string) =>
      start(await authApi.loginMFA(ch, code)),
    loginRecovery: async (ch: string, code: string) =>
      start(await authApi.loginRecovery(ch, code)),
    loginPasskey: async (ch: string, credential: unknown) =>
      start(await authApi.loginPasskey(ch, credential)),
    register: async (b: RegisterInput) => start(await authApi.register(b)),
    logout: async () => {
      await authApi.logout();
      queryClient.clear(); // the next account must not see this one's cached data
      setUser(null);
      setOrgs([]);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
