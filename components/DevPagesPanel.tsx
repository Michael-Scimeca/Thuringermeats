"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { account, accountService } from "@/lib/account";
import { DEV_PAGE_GROUPS, type GodModePersona } from "@/lib/god-mode";

/** Bottom-left dev drawer: God Mode toggle (Admin / Customer) + full clickable directory of every page. */
export function DevPagesPanel() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const me = account.use();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<string>("all");
  const [godEnabled, setGodEnabled] = useState(false);
  const [persona, setPersona] = useState<GodModePersona>("admin");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/dev/god-mode", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { enabled?: boolean; persona?: GodModePersona | null } | null) => {
        if (!active || !data) return;
        setGodEnabled(Boolean(data.enabled));
        if (data.persona) setPersona(data.persona);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function applyGodMode(
    nextEnabled: boolean,
    nextPersona: GodModePersona = persona,
    navigateTo?: string,
  ) {
    setBusy(true);
    setStatus("");
    try {
      const res = await fetch("/api/dev/god-mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: nextEnabled, persona: nextPersona }),
      });
      if (!res.ok) throw new Error();
      setGodEnabled(nextEnabled);
      setPersona(nextPersona);
      await accountService.refresh();
      setStatus(
        nextEnabled
          ? `God Mode ON as ${nextPersona === "admin" ? "Shop Admin" : "Customer (Sarah Miller)"}.`
          : "God Mode OFF.",
      );
      if (navigateTo && pathname !== navigateTo) {
        router.push(navigateTo);
      } else if (nextEnabled && pathname === "/admin/login") {
        router.push("/admin");
      }
      router.refresh();
    } catch {
      setStatus("Could not update God Mode.");
    } finally {
      setBusy(false);
    }
  }

  const totalPages = useMemo(
    () => new Set(DEV_PAGE_GROUPS.flatMap((g) => g.pages.map((p) => p.href))).size,
    [],
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const scoped = activeCat === "all" ? DEV_PAGE_GROUPS : DEV_PAGE_GROUPS.filter((g) => g.id === activeCat);
    if (!q) return scoped;
    return scoped
      .map((g) => ({
        ...g,
        pages: g.pages.filter(
          (p) =>
            p.label.toLowerCase().includes(q) ||
            p.href.toLowerCase().includes(q) ||
            g.group.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.pages.length > 0);
  }, [query, activeCat]);

  if (!open) {
    return (
      <button
        className="tm-tune-open tm-dev-open"
        type="button"
        data-god={godEnabled || undefined}
        onClick={() => setOpen(true)}
      >
        <i className="tm-dev-dot" data-god={godEnabled || undefined} aria-hidden="true" />
        {godEnabled ? `God Mode (${persona})` : `Dev Pages (${totalPages})`}
      </button>
    );
  }

  return (
    <aside className="tm-tune tm-tune-left tm-dev-panel" aria-label="God Mode and all pages">
      <header>
        <h2>Dev &amp; God Mode</h2>
        <button type="button" onClick={() => setOpen(false)}>Close</button>
      </header>

      <fieldset>
        <legend>God Mode</legend>
        <div className="tm-dev-god-row">
          <button
            type="button"
            className="tm-dev-god-toggle"
            data-god={godEnabled || undefined}
            disabled={busy}
            onClick={() => void applyGodMode(!godEnabled, persona)}
          >
            {godEnabled ? "⚡ God Mode ON" : "Enable God Mode"}
          </button>
        </div>

        <div className="tm-tune-seg" style={{ marginTop: 8 }}>
          <button
            type="button"
            aria-pressed={godEnabled && persona === "admin"}
            disabled={busy}
            onClick={() => void applyGodMode(true, "admin", "/admin")}
          >
            Admin →
          </button>
          <button
            type="button"
            aria-pressed={godEnabled && persona === "customer"}
            disabled={busy}
            onClick={() => void applyGodMode(true, "customer", "/account")}
          >
            Customer →
          </button>
        </div>

        <p className="tm-dev-whoami">
          {me ? (
            <>
              Viewing as <strong>{me.name}</strong> ({me.role === "admin" ? "Admin" : "Customer"})
            </>
          ) : (
            "Viewing as Guest (signed out)"
          )}
        </p>
        {status && <p className="tm-tune-status" role="status">{status}</p>}
      </fieldset>

      <fieldset>
        <legend>All Pages ({totalPages})</legend>
        <div className="tm-dev-cats" role="tablist" aria-label="Filter pages by category">
          <button
            type="button"
            role="tab"
            aria-selected={activeCat === "all"}
            className="tm-dev-cat-pill"
            data-active={activeCat === "all" || undefined}
            onClick={() => setActiveCat("all")}
          >
            All
          </button>
          {DEV_PAGE_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={activeCat === g.id}
              className="tm-dev-cat-pill"
              data-active={activeCat === g.id || undefined}
              onClick={() => setActiveCat(g.id)}
            >
              {g.shortLabel}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="tm-dev-search"
          placeholder="Filter pages or paths…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <div className="tm-dev-groups">
          {filteredGroups.map((g) => (
            <div key={g.id} className="tm-dev-group">
              <p className="tm-dev-group-title">{g.group} ({g.pages.length})</p>
              <ul className="tm-dev-list">
                {g.pages.map((p) => {
                  const baseHref = p.href.split("?")[0];
                  const isCurrent = pathname === baseHref && !p.href.includes("?");
                  return (
                    <li key={`${g.id}-${p.href}`}>
                      <Link
                        href={p.href}
                        className="tm-dev-link"
                        aria-current={isCurrent ? "page" : undefined}
                      >
                        <span className="tm-dev-link-main">
                          <strong>{p.label}</strong>
                          <code>{p.href}</code>
                        </span>
                        {p.badge && <span className="tm-dev-badge">{p.badge}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </fieldset>
    </aside>
  );
}

