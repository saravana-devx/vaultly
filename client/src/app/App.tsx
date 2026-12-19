import { useState, type ReactElement } from "react";
import { Routes, Route, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth";
import { Landing } from "@/features/landing";
import { Login, Register, StepUpPrompt } from "@/features/auth";
import { Shell } from "@/components/layout";
import { Dashboard } from "@/features/dashboard";
import { Projects, Project } from "@/features/projects";
import { Members, Invite } from "@/features/members";
import { Agents } from "@/features/agents";
import { Audit } from "@/features/audit";
import { Scanner } from "@/features/scanner";
import { Settings } from "@/features/settings";
import { Docs } from "@/features/docs";
import { AssistantWidget, useAssistantStatus } from "@/features/assistant";
import { ConfirmHost, Toaster } from "@/components/ui";
import { spinner, splash } from "@/components/ui";

function Private({ children }: { children: ReactElement }) {
  const { user, loading } = useAuth();
  if (loading)
    return (
      <div className={splash}>
        <div className={spinner} />
      </div>
    );
  return user ? children : <Navigate to="/login" replace />;
}

function Public({ children }: { children: ReactElement }) {
  const { user, loading } = useAuth();
  const [params] = useSearchParams();
  if (loading)
    return (
      <div className={splash}>
        <div className={spinner} />
      </div>
    );
  const next = params.get("next");
  return user ? (
    <Navigate
      to={
        next && next.startsWith("/") && !next.startsWith("//")
          ? next
          : "/dashboard"
      }
      replace
    />
  ) : (
    children
  );
}

export default function App() {
  const { user, loading } = useAuth();
  const assistant = useAssistantStatus(!!user).data?.enabled ?? false;
  const [chatOpen, setChatOpen] = useState(false);
  return (
    <>
      <Routes>
        <Route
          path="/"
          element={
            loading ? (
              <div className={splash}>
                <div className={spinner} />
              </div>
            ) : (
              <Landing signedIn={!!user} />
            )
          }
        />
        <Route
          path="/login"
          element={
            <Public>
              <Login />
            </Public>
          }
        />
        <Route
          path="/register"
          element={
            <Public>
              <Register />
            </Public>
          }
        />
        <Route path="/invite/:token" element={<Invite />} />
        <Route path="/docs" element={<Docs />} />
        <Route path="/docs/:slug" element={<Docs />} />
        <Route
          path="/dashboard"
          element={
            <Private>
              <Shell
                onAskDocs={assistant ? () => setChatOpen(true) : undefined}
              />
            </Private>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="projects" element={<Projects />} />
          <Route path="projects/:pid" element={<Project />} />
          <Route path="members" element={<Members />} />
          <Route path="agents" element={<Agents />} />
          <Route path="scanner" element={<Scanner />} />
          <Route path="audit" element={<Audit />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {/* Here, not in the Shell, so one chat follows the user between the app and the docs. */}
      {user && assistant && (
        <AssistantWidget
          key={user.id}
          userId={user.id}
          name={user.name}
          open={chatOpen}
          onOpenChange={setChatOpen}
        />
      )}
      <Toaster />
      <ConfirmHost />
      <StepUpPrompt />
    </>
  );
}
