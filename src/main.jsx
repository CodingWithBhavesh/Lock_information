import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "bootstrap/dist/css/bootstrap.min.css";
import "./style.css";
import Quiz from "./components/pokimon";
import db from "./client";
import { validate, errors } from "./logic";

function App() {
  const [view, setView] = useState("create"),
    [email, E] = useState(""),
    [pw, P] = useState(""),
    [confirm, C] = useState(""),
    [name, N] = useState("");
  const [note, T] = useState(""),
    [saved, S] = useState(null),
    [busy, B] = useState(false),
    [msg, M] = useState(""),
    [show, H] = useState(false);
  const [dark, D] = useState(false);
  const dirty = note !== (saved?.note ?? "");
  function clear(next) {
    setView(next);
    E("");
    P("");
    C("");
    N("");
    T("");
    S(null);
    M("");
    H(false);
  }
  function go(next) {
    if (!busy && (!dirty || window.confirm("Discard unsaved changes?")))
      clear(next);
  }
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!saved || busy || dirty) return;
    let timer;
    function reset() {
      clearTimeout(timer);
      timer = setTimeout(() => clear("open"), 300000);
    }
    const events = ["keydown", "pointerdown", "scroll", "pointermove"];
    events.forEach((x) => window.addEventListener(x, reset));
    reset();
    return () => {
      clearTimeout(timer);
      events.forEach((x) => window.removeEventListener(x, reset));
    };
  }, [saved, busy, dirty]);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const addr = email.trim().toLowerCase();
    const issue = validate(view, addr, pw, confirm, note);
    if (issue) return M(issue);
    B(true);
    M("");
    try {
      const { data, error } = await db
        .rpc("locker_action", {
          op: view,
          addr,
          pw,
          person: view === "create" ? name : null,
          body: view === "open" ? null : note,
          ver: saved?.revision ?? null,
        })
        .abortSignal(AbortSignal.timeout(20000));
      if (error || !data) throw Error();
      if (data.error) return M(errors[data.error] || errors.invalid);
      if (typeof data.note !== "string" || !Number.isInteger(data.revision))
        throw Error();
      navigator.vibrate?.(60);
      if (view === "create") {
        clear("open");
        E(addr);
        M("Saved. Enter your password to reopen.");
      } else {
        T(data.note);
        S(data);
        setView("save");
        H(false);
        M(view === "save" ? "Changes saved." : "");
      }
    } catch {
      M(
        "No confirmation from the server. Check your connection and reopen before retrying a save.",
      );
    } finally {
      B(false);
    }
  }
  return (
    <main
      data-bs-theme={dark ? "dark" : "light"}
      className="bg-body text-body min-vh-100 py-4 px-3"
    >
      <div className="locker">
        <header className="d-flex justify-content-between align-items-center mb-4">
          <h1>Notes Locker</h1>
          <button
            className="btn btn-outline-secondary"
            onClick={() => D(!dark)}
          >
            {dark ? "Light" : "Dark"}
          </button>
        </header>
        <nav className="d-flex gap-2 flex-wrap mb-4">
          {Object.entries({
            create: "Add note",
            open: "Access notes",
            quiz: "Pokémon quiz",
          }).map(([k, v]) => (
            <button
              key={k}
              disabled={busy || view === k}
              className={
                "btn btn-" + (view === k ? "primary" : "outline-primary")
              }
              onClick={() => go(k)}
            >
              {v}
            </button>
          ))}
        </nav>
        {view === "quiz" ? (
          <Quiz />
        ) : (
          <form onSubmit={submit} className="border rounded-4 p-4 shadow-sm">
            <fieldset disabled={busy}>
              {view === "save" ? (
                <>
                  <div className="d-flex justify-content-between align-items-center">
                    <strong>{email}</strong>
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => go("open")}
                    >
                      Lock
                    </button>
                  </div>
                  {saved.updated && (
                    <small>
                      Last saved {new Date(saved.updated).toLocaleString()}
                    </small>
                  )}
                  <p className="small">
                    {dirty
                      ? "Auto-lock paused while you have unsaved changes."
                      : "Locks after 5 minutes of inactivity."}
                  </p>
                </>
              ) : (
                <>
                  {view === "create" && (
                    <label>
                      Full name
                      <input
                        required
                        maxLength={100}
                        autoComplete="name"
                        value={name}
                        onChange={(e) => N(e.target.value)}
                      />
                    </label>
                  )}
                  <label>
                    Email
                    <input
                      required
                      type="email"
                      maxLength={320}
                      autoComplete="username"
                      value={email}
                      onChange={(e) => E(e.target.value)}
                    />
                  </label>
                  <div className="d-flex flex-wrap gap-2">
                    {[
                      "gmail.com",
                      "outlook.com",
                      "yahoo.com",
                      "hotmail.com",
                    ].map((d) => (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        key={d}
                        onClick={() => E(email.split("@")[0] + "@" + d)}
                      >
                        @{d}
                      </button>
                    ))}
                  </div>
                  <label>
                    Password
                    <input
                      required
                      type={show ? "text" : "password"}
                      autoComplete={
                        view === "open" ? "current-password" : "new-password"
                      }
                      value={pw}
                      onChange={(e) => P(e.target.value)}
                    />
                  </label>
                  {view === "create" && (
                    <>
                      <small>
                        Use 10+ characters. Each password opens one note.
                        Forgotten passwords cannot be reset.
                      </small>
                      <label>
                        Confirm password
                        <input
                          required
                          type={show ? "text" : "password"}
                          autoComplete="new-password"
                          value={confirm}
                          onChange={(e) => C(e.target.value)}
                        />
                      </label>
                    </>
                  )}
                  <label className="mb-3">
                    <input
                      type="checkbox"
                      checked={show}
                      onChange={() => H(!show)}
                    />{" "}
                    Show password
                  </label>
                </>
              )}
              {view !== "open" && (
                <>
                  <label>
                    Note
                    <textarea
                      rows="8"
                      required
                      maxLength={100000}
                      value={note}
                      onChange={(e) => {
                        T(e.target.value);
                        M("");
                      }}
                    />
                  </label>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <small>{note.length.toLocaleString()} / 100,000</small>
                    <button
                      type="button"
                      className="btn btn-link"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(note);
                          M("Copied.");
                        } catch {
                          M("Select the text to copy it manually.");
                        }
                      }}
                    >
                      Copy note
                    </button>
                  </div>
                </>
              )}
              <button
                disabled={view === "save" && !dirty}
                className="btn btn-primary w-100"
              >
                {busy
                  ? "Working…"
                  : {
                      create: "Lock note",
                      open: "Open note",
                      save: "Save changes",
                    }[view]}
              </button>
            </fieldset>
            <div role="status" className="mt-2">
              {msg}
            </div>
          </form>
        )}
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);
