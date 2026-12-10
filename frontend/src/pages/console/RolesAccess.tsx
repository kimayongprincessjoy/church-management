import { type FormEvent, useEffect, useState } from "react";
import api, { errMsg } from "../../api";
import { fetchAccessMatrix, groupLabel, invalidateAccessCache, AREA_LABELS } from "../../permissions";
import type { AccessMatrix } from "../../types";

export default function RolesAccess() {
  const [data, setData] = useState<AccessMatrix | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchAccessMatrix().then(setData).catch(() => {});
  }, []);

  const toggle = (area: string, group: string) => {
    setSaved(false);
    setData((d) =>
      d
        ? { ...d, matrix: { ...d.matrix, [area]: { ...d.matrix[area], [group]: !d.matrix[area]?.[group] } } }
        : d
    );
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setError("");
    setSaved(false);
    try {
      const matrix = Object.fromEntries(data.areas.map((a) => [a, data.matrix[a] ?? {}]));
      await api.put("/access", matrix);
      invalidateAccessCache();
      setSaved(true);
    } catch (err: any) {
      setError(errMsg(err, "Failed to save access settings"));
    }
  };

  if (!data) return <div className="loading-screen">Loading…</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Roles &amp; Access</h2>
          <p style={{ color: "var(--muted)", margin: "4px 0 0" }}>
            Suggested defaults. Adjust them to match your church.
          </p>
        </div>
      </div>
      <div className="card" style={{ padding: 0, overflowX: "auto" }}>
        <form onSubmit={save}>
          <table className="access-matrix">
            <thead>
              <tr>
                <th style={{ textAlign: "left" }}>Area</th>
                <th>Church Admin</th>
                {data.groups.map((g) => (
                  <th key={g}>{groupLabel(g)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.areas.map((area) => (
                <tr key={area}>
                  <td className="area">{AREA_LABELS[area] ?? area}</td>
                  <td className="always">Always</td>
                  {data.groups.map((g) => (
                    <td key={g}>
                      <input
                        type="checkbox"
                        checked={!!data.matrix[area]?.[g]}
                        onChange={() => toggle(area, g)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {error && <div className="error-text" style={{ padding: "0 16px" }}>{error}</div>}
          {saved && <div className="success-text" style={{ padding: "0 16px" }}>Access settings saved</div>}
          <div style={{ padding: "16px" }}>
            <button className="btn btn-primary" type="submit">Save Access</button>
          </div>
        </form>
      </div>
    </div>
  );
}
