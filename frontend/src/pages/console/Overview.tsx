import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import type { SystemChurchSummary } from "../../types";

export default function ConsoleOverview() {
  const navigate = useNavigate();
  const [churches, setChurches] = useState<SystemChurchSummary[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () => {
      api.get<SystemChurchSummary[]>("/system/churches")
        .then(({ data }) => {
          if (!active) return;
          setChurches(data);
          setLoadError("");
        })
        .catch(() => {
          if (active) setLoadError("Could not load the church directory. Please try again.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };
    load();
    const interval = window.setInterval(load, 30_000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [reloadCount]);

  const totals = useMemo(
    () => churches.reduce(
      (result, church) => ({
        users: result.users + church.user_count,
        members: result.members + church.member_count,
      }),
      { users: 0, members: 0 },
    ),
    [churches],
  );
  const filteredChurches = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return term ? churches.filter((church) => church.name.toLocaleLowerCase().includes(term)) : churches;
  }, [churches, query]);

  return (
    <div className="console-overview">
      <div className="console-page-heading">
        <div>
          <h1>System Overview</h1>
          <p>Platform-wide view of churches and their accounts</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate("/console/churches")}>
          <span aria-hidden="true">+</span> New church
        </button>
      </div>

      <section className="console-stat-grid" aria-label="Platform totals">
        {[
          { title: "Churches", value: churches.length, note: "Registered organizations", href: "#church-directory" },
          { title: "User accounts", value: totals.users, note: "Logins", href: "#account-count" },
          { title: "Members", value: totals.members, note: "Church members", href: "#member-count" },
        ].map((stat) => (
          <a className="console-stat" href={stat.href} key={stat.title}>
            <span className="console-stat-label">{stat.title}</span>
            <span className="console-stat-value">{loading ? <span className="console-skeleton console-number-skeleton" aria-label="Loading" /> : stat.value}</span>
            <span className="console-stat-note">{stat.note}</span>
          </a>
        ))}
      </section>

      <section className="console-panel console-directory" id="church-directory" aria-labelledby="church-directory-title" aria-busy={loading}>
        <div className="console-panel-heading">
          <div>
            <h2 id="church-directory-title">Churches</h2>
            <p>{loading ? "Loading platform churches…" : `${churches.length} church${churches.length === 1 ? "" : "es"} in the platform`}</p>
          </div>
          <label className="console-search">
            <span className="sr-only">Search churches</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
              <circle cx="8.8" cy="8.8" r="5.8" stroke="currentColor" strokeWidth="1.7" />
              <path d="m13.2 13.2 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Search churches"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>

        <div className="console-table-wrap">
          <table className="console-table">
            <thead>
              <tr>
                <th scope="col">Church name</th>
                <th scope="col" id="member-count">Members</th>
                <th scope="col" id="account-count">User accounts</th>
                <th scope="col">Status</th>
                <th scope="col">Date created</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [0, 1].map((row) => (
                  <tr className="console-loading-row" key={row} aria-hidden="true">
                    <td colSpan={5}><span className="console-skeleton" /></td>
                  </tr>
                ))
              ) : loadError ? (
                <tr>
                  <td colSpan={5} className="console-empty-state" role="alert">
                    <strong>Church list unavailable</strong>
                    <span>{loadError}</span>
                    <button
                      className="btn btn-ghost"
                      onClick={() => {
                        setLoading(true);
                        setReloadCount((count) => count + 1);
                      }}
                    >
                      Retry
                    </button>
                  </td>
                </tr>
              ) : filteredChurches.length > 0 ? (
                filteredChurches.map((church) => (
                  <tr key={church.id}>
                    <td data-label="Church name">
                      <span className="console-church-name">{church.name}</span>
                      <span className="console-church-meta">{church.is_public ? "Public listing" : "Private church"}</span>
                    </td>
                    <td data-label="Members">{church.member_count}</td>
                    <td data-label="User accounts">{church.user_count}</td>
                    <td data-label="Status">
                      <span className={`console-status ${church.user_count > 0 ? "is-active" : "is-pending"}`}>
                        <span aria-hidden="true" />
                        {church.user_count > 0 ? "Active" : "Pending"}
                      </span>
                    </td>
                    <td data-label="Date created" className="console-date-placeholder" title="Creation dates are not available in the current church summary">Not recorded</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="console-empty-state">
                    {churches.length === 0 ? (
                      <>
                        <strong>No churches yet</strong>
                        <span>Create the first church to get started.</span>
                        <button className="btn btn-primary" onClick={() => navigate("/console/churches")}>+ New church</button>
                      </>
                    ) : (
                      <>
                        <strong>No matching churches</strong>
                        <span>Try a different search term.</span>
                      </>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

    </div>
  );
}
