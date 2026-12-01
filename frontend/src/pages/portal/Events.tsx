import { useEffect, useMemo, useState } from "react";
import api from "../../api";
import type { ChurchEvent } from "../../types";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function PortalEvents() {
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [events, setEvents] = useState<ChurchEvent[]>([]);
  const [selected, setSelected] = useState<Date>(() => new Date());

  useEffect(() => {
    const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59);
    api
      .get<ChurchEvent[]>("/me/events", { params: { start: start.toISOString(), end: end.toISOString() } })
      .then((r) => setEvents(r.data))
      .catch(() => setEvents([]));
  }, [cursor]);

  const byDay = useMemo(() => {
    const map = new Map<string, ChurchEvent[]>();
    events.forEach((e) => {
      const key = new Date(e.start_at).toDateString();
      map.set(key, [...(map.get(key) ?? []), e]);
    });
    return map;
  }, [events]);

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const arr: (Date | null)[] = [];
    for (let i = 0; i < startOffset; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(new Date(year, month, d));
    return arr;
  }, [cursor]);

  const today = new Date();
  const isToday = (d: Date) => d.toDateString() === today.toDateString();
  const isSelected = (d: Date) => d.toDateString() === selected.toDateString();
  const selectedEvents = byDay.get(selected.toDateString()) ?? [];

  const shift = (n: number) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + n, 1));

  return (
    <div>
      <div className="page-header">
        <h2>Events</h2>
      </div>
      <div className="card">
        <div className="page-header" style={{ marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>
            {cursor.toLocaleString("default", { month: "long", year: "numeric" })}
          </h3>
          <div className="toolbar" style={{ marginBottom: 0 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => shift(-1)}>Previous</button>
            <button className="btn btn-ghost btn-sm" onClick={() => { setCursor(new Date(today.getFullYear(), today.getMonth(), 1)); setSelected(today); }}>Today</button>
            <button className="btn btn-ghost btn-sm" onClick={() => shift(1)}>Next</button>
          </div>
        </div>
        <div className="calendar-grid" style={{ marginTop: 12 }}>
          {WEEKDAYS.map((w) => (
            <div key={w} style={{ textAlign: "center", fontSize: ".72rem", fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>{w}</div>
          ))}
          {cells.map((d, i) =>
            d === null ? (
              <div key={`e${i}`} />
            ) : (
              <div
                key={d.toISOString()}
                className={`cal-day ${isToday(d) ? "today" : ""} ${isSelected(d) ? "selected-day" : ""}`}
                style={{
                  minHeight: 64, cursor: "pointer",
                  outline: isSelected(d) ? "2px solid var(--primary)" : "none",
                }}
                onClick={() => setSelected(d)}
              >
                <div className="day-num" style={{ marginBottom: 4 }}>{d.getDate()}</div>
                {(byDay.get(d.toDateString()) ?? []).slice(0, 2).map((e) => (
                  <div key={e.id} className="cal-event">{e.title}</div>
                ))}
              </div>
            )
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <h3>
          {selected.toLocaleDateString("default", { weekday: "long", month: "long", day: "numeric" })}
        </h3>
        {selectedEvents.length ? (
          selectedEvents.map((e) => (
            <div className="portal-item" key={e.id}>
              <div className="event-info">
                <div className="event-name">{e.title}</div>
                <div className="event-meta">
                  <span>{new Date(e.start_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                  {e.venue && <span>• {e.venue}</span>}
                  <span className="badge blue">{e.category}</span>
                </div>
                {e.description && <div className="event-meta" style={{ marginTop: 4 }}>{e.description}</div>}
              </div>
            </div>
          ))
        ) : (
          <p style={{ color: "var(--muted)", margin: 0 }}>No events on this day.</p>
        )}
      </div>
    </div>
  );
}
