"use client";
import { useState, useEffect, useRef } from "react";
import { SignInButton, SignUpButton, useAuth, useClerk } from "@clerk/nextjs";
import { Activity } from "lucide-react";
import { initial, State } from "./model";
import Studio from "./studio";
function Welcome({ children }: { children: React.ReactNode }) {
  return (
    <main className="entry">
      <section>
        <strong>
          <Activity /> FORGE
        </strong>
        <h1>Training journal</h1>
        <p>
          Log each set. Review your sessions. Explore how your training changes
          over time.
        </p>
        {children}
      </section>
    </main>
  );
}
function Cloud() {
  const { isLoaded, userId } = useAuth();
  const { signOut } = useClerk();
  if (!isLoaded) return <Welcome>Loading…</Welcome>;
  if (!userId)
    return (
      <Welcome>
        <SignInButton mode="modal">
          <button className="red">Log in</button>
        </SignInButton>{" "}
        <SignUpButton mode="modal">
          <button>Sign up</button>
        </SignUpButton>
      </Welcome>
    );
  return (
    <Journal
      key={userId}
      user={userId}
      logout={() => signOut({ redirectUrl: "/" })}
    />
  );
}
export default function Gateway({ cloud }: { cloud: boolean }) {
  const [open, set] = useState(false);
  if (cloud) return <Cloud />;
  return open ? (
    <Journal user="" logout={() => location.reload()} />
  ) : (
    <Welcome>
      <button className="red" onClick={() => set(true)}>
        Open local journal →
      </button>
      <p>Saved only in this browser.</p>
    </Welcome>
  );
}
function Journal({ user, logout }: { user: string; logout: () => unknown }) {
  const [data, D] = useState<State>(),
    [status, S] = useState("Loading…"),
    rev = useRef(0),
    queue = useRef(Promise.resolve()),
    latest = useRef<State | undefined>(undefined);
  async function request(method: string, payload?: State) {
    let res = await fetch("/api/journal", {
      method,
      cache: "no-store",
      headers: { "x-forge-user": user, "Content-Type": "application/json" },
      body: payload
        ? JSON.stringify({ revision: rev.current, payload })
        : undefined,
    });
    if (!res.ok) throw Error(String(res.status));
    return res.json();
  }
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        let row = user ? await request("GET") : null;
        if (!active) return;
        rev.current = Number(row?.revision || 0);
        D(
          (user ? row?.payload : JSON.parse(localStorage.forge || "null")) ||
            initial(),
        );
        S("");
      } catch {
        if (active) S("Could not load. Check database setup and refresh.");
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user]);
  function save(next: State) {
    D(next);
    latest.current = next;
    S("Saving…");
    queue.current = queue.current.then(async () => {
      if (latest.current !== next) return;
      try {
        if (user) rev.current = (await request("PUT", next)).revision;
        else localStorage.forge = JSON.stringify(next);
        if (latest.current === next) S("Saved");
      } catch (e) {
        S(
          "Unsaved • " +
            ((e as Error).message === "409"
              ? "Another device saved changes. Copy edits before reloading."
              : "Check connection and storage before retrying."),
        );
      }
    });
  }
  async function exit(remove = false) {
    if (remove && !confirm("Permanently delete all workouts and your account?"))
      return;
    await queue.current;
    try {
      if (remove) {
        if (user) await request("DELETE");
        else localStorage.removeItem("forge");
      }
      await logout();
    } catch {
      S(
        remove
          ? "Deletion may be incomplete. Reload to check your account."
          : "Logout failed. Retry.",
      );
    }
  }
  return data ? (
    <Studio data={data} save={save} status={status} exit={exit} local={!user} />
  ) : (
    <Welcome>{status}</Welcome>
  );
}
