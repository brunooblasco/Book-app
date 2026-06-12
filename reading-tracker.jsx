import { useState, useEffect } from "react";

const BOOKS = [
  { id: 1, title: "Buy Then Build", author: "Walker Deibel", pages: 285, color: "#E8A87C", status: "reading" },
  { id: 2, title: "The Outsiders", author: "William Thorndike", pages: 256, color: "#7EB8A4", status: "pending" },
  { id: 3, title: "Un Paso por Delante de Wall Street", author: "Peter Lynch", pages: 320, color: "#9B8EC4", status: "pending" },
  { id: 4, title: "El Pequeño Libro que Bate al Mercado", author: "Joel Greenblatt", pages: 155, color: "#E87C7C", status: "pending" },
  { id: 5, title: "El Inversor Inteligente", author: "Benjamin Graham", pages: 640, color: "#7CA8E8", status: "pending" },
  { id: 6, title: "Pensar Rápido, Pensar Despacio", author: "Daniel Kahneman", pages: 512, color: "#E8D87C", status: "pending" },
  { id: 7, title: "Cuando el Dinero Muere", author: "Adam Fergusson", pages: 288, color: "#A8C47C", status: "pending" },
];

const STORAGE_KEY = "bruno_reading_tracker_v1";

const defaultState = () => ({
  books: BOOKS.map(b => ({ ...b, pagesRead: b.id === 1 ? 40 : 0, sessions: [], notes: [], status: b.status })),
  sessions: [], // { date, bookId, minutes, pages }
  notes: [],    // { id, bookId, text, date, highlight }
  streak: 0,
  lastReadDate: null,
});

function getTodayStr() {
  return new Date().toISOString().split("T")[0];
}

function calcStreak(sessions) {
  if (!sessions.length) return 0;
  const days = [...new Set(sessions.map(s => s.date))].sort().reverse();
  const today = getTodayStr();
  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  if (days[0] !== today && days[0] !== yesterday) return 0;
  let streak = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1]);
    const curr = new Date(days[i]);
    const diff = (prev - curr) / 86400000;
    if (diff === 1) streak++;
    else break;
  }
  return streak;
}

function getTotalMinutes(sessions) {
  return sessions.reduce((a, s) => a + s.minutes, 0);
}

function getBookSessions(sessions, bookId) {
  return sessions.filter(s => s.bookId === bookId);
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const raw = window._readingData;
      return raw ? JSON.parse(raw) : defaultState();
    } catch { return defaultState(); }
  });
  const [view, setView] = useState("dashboard"); // dashboard | library | log | notes
  const [selectedBook, setSelectedBook] = useState(null);
  const [logForm, setLogForm] = useState({ bookId: 1, minutes: "", pages: "" });
  const [noteForm, setNoteForm] = useState({ bookId: 1, text: "", highlight: false });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    window._readingData = JSON.stringify(state);
  }, [state]);

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  }

  function logSession() {
    if (!logForm.minutes || !logForm.pages) return;
    const session = {
      id: Date.now(),
      bookId: Number(logForm.bookId),
      minutes: Number(logForm.minutes),
      pages: Number(logForm.pages),
      date: getTodayStr(),
    };
    setState(prev => {
      const sessions = [...prev.sessions, session];
      const books = prev.books.map(b => {
        if (b.id === session.bookId) {
          const newPages = Math.min(b.pagesRead + session.pages, b.pages);
          const newStatus = newPages >= b.pages ? "done" : "reading";
          return { ...b, pagesRead: newPages, status: newStatus };
        }
        // set others that aren't done back to pending if they were never reading
        return b;
      });
      const streak = calcStreak(sessions);
      return { ...prev, sessions, books, streak, lastReadDate: getTodayStr() };
    });
    setLogForm(f => ({ ...f, minutes: "", pages: "" }));
    showToast("✅ Sesión registrada. ¡Sigue así!");
  }

  function addNote() {
    if (!noteForm.text.trim()) return;
    const note = {
      id: Date.now(),
      bookId: Number(noteForm.bookId),
      text: noteForm.text,
      highlight: noteForm.highlight,
      date: getTodayStr(),
    };
    setState(prev => ({ ...prev, notes: [...prev.notes, note] }));
    setNoteForm(f => ({ ...f, text: "", highlight: false }));
    showToast("📝 Nota guardada.");
  }

  function deleteNote(id) {
    setState(prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== id) }));
  }

  function markDone(bookId) {
    setState(prev => ({
      ...prev,
      books: prev.books.map(b => b.id === bookId ? { ...b, status: "done", pagesRead: b.pages } : b),
    }));
    showToast("🎉 ¡Libro terminado! Grande.");
  }

  function resetBook(bookId) {
    setState(prev => ({
      ...prev,
      books: prev.books.map(b => b.id === bookId ? { ...b, status: "pending", pagesRead: 0 } : b),
      sessions: prev.sessions.filter(s => s.bookId !== bookId),
    }));
  }

  const totalMinutes = getTotalMinutes(state.sessions);
  const booksRead = state.books.filter(b => b.status === "done").length;
  const todaySessions = state.sessions.filter(s => s.date === getTodayStr());
  const todayMinutes = getTotalMinutes(todaySessions);
  const streak = calcStreak(state.sessions);
  const readToday = todaySessions.length > 0;

  const styles = {
    app: {
      fontFamily: "'Inter', -apple-system, sans-serif",
      background: "#0F0E17",
      minHeight: "100vh",
      color: "#FFFFFE",
      maxWidth: 480,
      margin: "0 auto",
      paddingBottom: 80,
    },
    header: {
      padding: "24px 20px 0",
      borderBottom: "1px solid #1E1D2E",
    },
    headerTop: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: 4,
    },
    appName: {
      fontSize: 11,
      fontWeight: 700,
      letterSpacing: "0.15em",
      color: "#A7A9BE",
      textTransform: "uppercase",
    },
    streakBadge: {
      background: readToday ? "#FF8906" : "#1E1D2E",
      color: readToday ? "#FFFFFE" : "#A7A9BE",
      borderRadius: 20,
      padding: "4px 12px",
      fontSize: 13,
      fontWeight: 700,
      display: "flex",
      alignItems: "center",
      gap: 4,
    },
    headline: {
      fontSize: 26,
      fontWeight: 800,
      lineHeight: 1.1,
      marginBottom: 20,
      marginTop: 6,
    },
    accent: { color: "#FF8906" },
    nav: {
      display: "flex",
      borderTop: "1px solid #1E1D2E",
      position: "fixed",
      bottom: 0,
      left: "50%",
      transform: "translateX(-50%)",
      width: "100%",
      maxWidth: 480,
      background: "#0F0E17",
      zIndex: 100,
    },
    navBtn: (active) => ({
      flex: 1,
      padding: "14px 0",
      background: "none",
      border: "none",
      color: active ? "#FF8906" : "#A7A9BE",
      fontSize: 11,
      fontWeight: active ? 700 : 500,
      cursor: "pointer",
      letterSpacing: "0.05em",
      textTransform: "uppercase",
      borderTop: active ? "2px solid #FF8906" : "2px solid transparent",
      transition: "all 0.15s",
    }),
    section: { padding: "20px 20px 0" },
    card: {
      background: "#1E1D2E",
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
    },
    statGrid: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: 10,
      marginBottom: 16,
    },
    statCard: (color) => ({
      background: "#1E1D2E",
      borderRadius: 14,
      padding: "14px 16px",
      borderLeft: `3px solid ${color}`,
    }),
    statNum: {
      fontSize: 28,
      fontWeight: 800,
      lineHeight: 1,
      marginBottom: 2,
    },
    statLabel: {
      fontSize: 11,
      color: "#A7A9BE",
      fontWeight: 600,
      textTransform: "uppercase",
      letterSpacing: "0.08em",
    },
    progressBar: (pct, color) => ({
      height: 6,
      background: "#0F0E17",
      borderRadius: 3,
      marginTop: 8,
      overflow: "hidden",
    }),
    progressFill: (pct, color) => ({
      height: "100%",
      width: `${Math.min(pct * 100, 100)}%`,
      background: color,
      borderRadius: 3,
      transition: "width 0.5s ease",
    }),
    bookCard: (color, active) => ({
      background: "#1E1D2E",
      borderRadius: 14,
      padding: "14px 16px",
      marginBottom: 10,
      borderLeft: `4px solid ${color}`,
      cursor: "pointer",
      opacity: active ? 1 : 0.85,
      transition: "all 0.15s",
    }),
    bookTitle: {
      fontSize: 15,
      fontWeight: 700,
      marginBottom: 2,
    },
    bookAuthor: {
      fontSize: 12,
      color: "#A7A9BE",
      marginBottom: 8,
    },
    tag: (color) => ({
      fontSize: 10,
      fontWeight: 700,
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      color,
      background: color + "20",
      borderRadius: 6,
      padding: "2px 8px",
      display: "inline-block",
    }),
    input: {
      background: "#0F0E17",
      border: "1px solid #2E2D3E",
      borderRadius: 10,
      color: "#FFFFFE",
      padding: "10px 14px",
      fontSize: 14,
      width: "100%",
      boxSizing: "border-box",
      marginBottom: 8,
      outline: "none",
    },
    select: {
      background: "#0F0E17",
      border: "1px solid #2E2D3E",
      borderRadius: 10,
      color: "#FFFFFE",
      padding: "10px 14px",
      fontSize: 14,
      width: "100%",
      boxSizing: "border-box",
      marginBottom: 8,
      outline: "none",
    },
    btn: (color) => ({
      background: color || "#FF8906",
      color: "#FFFFFE",
      border: "none",
      borderRadius: 10,
      padding: "12px 20px",
      fontSize: 14,
      fontWeight: 700,
      cursor: "pointer",
      width: "100%",
      marginTop: 4,
    }),
    btnSecondary: {
      background: "#2E2D3E",
      color: "#FFFFFE",
      border: "none",
      borderRadius: 8,
      padding: "6px 14px",
      fontSize: 12,
      fontWeight: 600,
      cursor: "pointer",
    },
    label: {
      fontSize: 11,
      fontWeight: 700,
      color: "#A7A9BE",
      textTransform: "uppercase",
      letterSpacing: "0.1em",
      marginBottom: 4,
      display: "block",
    },
    sectionTitle: {
      fontSize: 13,
      fontWeight: 700,
      color: "#A7A9BE",
      textTransform: "uppercase",
      letterSpacing: "0.12em",
      marginBottom: 14,
    },
    toast: {
      position: "fixed",
      bottom: 90,
      left: "50%",
      transform: "translateX(-50%)",
      background: "#FF8906",
      color: "#FFFFFE",
      padding: "10px 22px",
      borderRadius: 20,
      fontSize: 14,
      fontWeight: 700,
      zIndex: 200,
      whiteSpace: "nowrap",
      boxShadow: "0 4px 20px #FF890644",
    },
    noteCard: {
      background: "#0F0E17",
      borderRadius: 10,
      padding: "12px 14px",
      marginBottom: 8,
      borderLeft: "3px solid #FF8906",
    },
    noteHighlight: {
      background: "#FF890615",
      borderLeft: "3px solid #FF8906",
    },
    divider: { height: 1, background: "#1E1D2E", margin: "16px 0" },
    weekRow: {
      display: "flex",
      gap: 6,
      marginBottom: 16,
    },
    dayDot: (active, isToday) => ({
      flex: 1,
      height: 36,
      borderRadius: 8,
      background: active ? "#FF8906" : "#1E1D2E",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: 10,
      fontWeight: 700,
      color: active ? "#FFFFFE" : "#A7A9BE",
      border: isToday ? "2px solid #FF8906" : "2px solid transparent",
    }),
  };

  // Last 7 days for activity grid
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() - (6 - i) * 86400000);
    const str = d.toISOString().split("T")[0];
    const label = ["D", "L", "M", "X", "J", "V", "S"][d.getDay()];
    const active = state.sessions.some(s => s.date === str);
    const isToday = str === getTodayStr();
    return { str, label, active, isToday };
  });

  // Dashboard
  const Dashboard = () => (
    <div>
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <span style={styles.appName}>Verano Lector 2025</span>
          <div style={styles.streakBadge}>
            🔥 {streak} {streak === 1 ? "día" : "días"}
          </div>
        </div>
        <div style={styles.headline}>
          {readToday ? <>Hoy has leído <span style={styles.accent}>{todayMinutes} min</span></> : <>¿Qué lees<br /><span style={styles.accent}>hoy?</span></>}
        </div>
      </div>
      <div style={styles.section}>
        {/* Week activity */}
        <div style={styles.sectionTitle}>Esta semana</div>
        <div style={styles.weekRow}>
          {last7.map(d => (
            <div key={d.str} style={styles.dayDot(d.active, d.isToday)}>{d.label}</div>
          ))}
        </div>

        {/* Stats */}
        <div style={styles.statGrid}>
          <div style={styles.statCard("#FF8906")}>
            <div style={styles.statNum}>{booksRead}<span style={{ fontSize: 14, color: "#A7A9BE" }}>/7</span></div>
            <div style={styles.statLabel}>Libros</div>
          </div>
          <div style={styles.statCard("#7EB8A4")}>
            <div style={styles.statNum}>{Math.round(totalMinutes / 60)}<span style={{ fontSize: 14, color: "#A7A9BE" }}>h</span></div>
            <div style={styles.statLabel}>Tiempo total</div>
          </div>
          <div style={styles.statCard("#9B8EC4")}>
            <div style={styles.statNum}>{state.sessions.reduce((a, s) => a + s.pages, 0)}</div>
            <div style={styles.statLabel}>Páginas</div>
          </div>
          <div style={styles.statCard("#E87C7C")}>
            <div style={styles.statNum}>{state.notes.length}</div>
            <div style={styles.statLabel}>Notas</div>
          </div>
        </div>

        {/* Overall progress */}
        <div style={styles.sectionTitle}>Progreso verano</div>
        {state.books.map((book, i) => {
          const pct = book.pagesRead / book.pages;
          return (
            <div key={book.id} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{i + 1}. {book.title}</span>
                <span style={{ fontSize: 12, color: book.color, fontWeight: 700 }}>
                  {book.status === "done" ? "✓" : `${Math.round(pct * 100)}%`}
                </span>
              </div>
              <div style={styles.progressBar(pct, book.color)}>
                <div style={styles.progressFill(pct, book.color)} />
              </div>
            </div>
          );
        })}

        {/* Quick log CTA */}
        {!readToday && (
          <div style={{ ...styles.card, marginTop: 16, textAlign: "center", border: "1px dashed #FF890644" }}>
            <div style={{ fontSize: 28, marginBottom: 6 }}>📖</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Aún no has leído hoy</div>
            <div style={{ fontSize: 12, color: "#A7A9BE", marginBottom: 12 }}>Aunque sean 15 minutos. No rompas la racha.</div>
            <button style={styles.btn()} onClick={() => setView("log")}>Registrar sesión</button>
          </div>
        )}
      </div>
    </div>
  );

  // Library
  const Library = () => (
    <div>
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <span style={styles.appName}>Tu lista</span>
        </div>
        <div style={styles.headline}>7 libros,<br /><span style={styles.accent}>un verano.</span></div>
      </div>
      <div style={styles.section}>
        {state.books.map((book, i) => {
          const pct = book.pagesRead / book.pages;
          const bookSessions = getBookSessions(state.sessions, book.id);
          const mins = getTotalMinutes(bookSessions);
          return (
            <div key={book.id} style={styles.bookCard(book.color, true)}
              onClick={() => { setSelectedBook(book.id === selectedBook ? null : book.id); }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, color: "#A7A9BE", fontWeight: 700, marginBottom: 2 }}>#{i + 1}</div>
                  <div style={styles.bookTitle}>{book.title}</div>
                  <div style={styles.bookAuthor}>{book.author}</div>
                </div>
                <span style={styles.tag(
                  book.status === "done" ? "#7EB8A4" :
                  book.status === "reading" ? "#FF8906" : "#A7A9BE"
                )}>
                  {book.status === "done" ? "Leído" : book.status === "reading" ? "Leyendo" : "Pendiente"}
                </span>
              </div>
              <div style={styles.progressBar(pct, book.color)}>
                <div style={styles.progressFill(pct, book.color)} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6, fontSize: 11, color: "#A7A9BE" }}>
                <span>{book.pagesRead} / {book.pages} págs</span>
                <span>{mins} min leídos</span>
              </div>
              {selectedBook === book.id && (
                <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                  {book.status !== "done" && (
                    <button style={{ ...styles.btnSecondary, background: "#7EB8A420", color: "#7EB8A4" }}
                      onClick={(e) => { e.stopPropagation(); markDone(book.id); }}>
                      ✓ Marcar leído
                    </button>
                  )}
                  <button style={{ ...styles.btnSecondary }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setLogForm(f => ({ ...f, bookId: book.id }));
                      setView("log");
                    }}>
                    + Sesión
                  </button>
                  <button style={{ ...styles.btnSecondary }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setNoteForm(f => ({ ...f, bookId: book.id }));
                      setView("notes");
                    }}>
                    📝 Nota
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  // Log session
  const LogSession = () => (
    <div>
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <span style={styles.appName}>Registrar</span>
        </div>
        <div style={styles.headline}>Sesión de<br /><span style={styles.accent}>lectura</span></div>
      </div>
      <div style={styles.section}>
        <div style={styles.card}>
          <label style={styles.label}>Libro</label>
          <select style={styles.select} value={logForm.bookId}
            onChange={e => setLogForm(f => ({ ...f, bookId: e.target.value }))}>
            {state.books.map(b => (
              <option key={b.id} value={b.id}>{b.title}</option>
            ))}
          </select>

          <label style={styles.label}>Minutos leídos</label>
          <input style={styles.input} type="number" placeholder="ej. 30"
            value={logForm.minutes} onChange={e => setLogForm(f => ({ ...f, minutes: e.target.value }))} />

          <label style={styles.label}>Páginas leídas</label>
          <input style={styles.input} type="number" placeholder="ej. 20"
            value={logForm.pages} onChange={e => setLogForm(f => ({ ...f, pages: e.target.value }))} />

          <button style={styles.btn()} onClick={logSession}>Guardar sesión</button>
        </div>

        {/* Recent sessions */}
        {state.sessions.length > 0 && (
          <>
            <div style={styles.sectionTitle}>Últimas sesiones</div>
            {[...state.sessions].reverse().slice(0, 5).map(s => {
              const book = state.books.find(b => b.id === s.bookId);
              return (
                <div key={s.id} style={{ ...styles.card, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px" }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700 }}>{book?.title}</div>
                    <div style={{ fontSize: 11, color: "#A7A9BE" }}>{s.date}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#FF8906" }}>{s.minutes} min</div>
                    <div style={{ fontSize: 11, color: "#A7A9BE" }}>{s.pages} págs</div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );

  // Notes
  const Notes = () => (
    <div>
      <div style={styles.header}>
        <div style={styles.headerTop}>
          <span style={styles.appName}>Notas</span>
        </div>
        <div style={styles.headline}>Ideas y<br /><span style={styles.accent}>highlights</span></div>
      </div>
      <div style={styles.section}>
        <div style={styles.card}>
          <label style={styles.label}>Libro</label>
          <select style={styles.select} value={noteForm.bookId}
            onChange={e => setNoteForm(f => ({ ...f, bookId: e.target.value }))}>
            {state.books.map(b => (
              <option key={b.id} value={b.id}>{b.title}</option>
            ))}
          </select>

          <label style={styles.label}>Nota o cita</label>
          <textarea style={{ ...styles.input, minHeight: 80, resize: "vertical" }}
            placeholder="Escribe una idea, cita o reflexión..."
            value={noteForm.text}
            onChange={e => setNoteForm(f => ({ ...f, text: e.target.value }))} />

          <label style={{ ...styles.label, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
            <input type="checkbox" checked={noteForm.highlight}
              onChange={e => setNoteForm(f => ({ ...f, highlight: e.target.checked }))} />
            Marcar como highlight importante
          </label>

          <button style={styles.btn()} onClick={addNote}>Guardar nota</button>
        </div>

        {state.notes.length > 0 && (
          <>
            <div style={styles.sectionTitle}>Todas las notas ({state.notes.length})</div>
            {[...state.notes].reverse().map(note => {
              const book = state.books.find(b => b.id === note.bookId);
              return (
                <div key={note.id} style={{ ...styles.noteCard, ...(note.highlight ? styles.noteHighlight : {}) }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: book?.color || "#FF8906" }}>{book?.title}</span>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {note.highlight && <span style={{ fontSize: 10, color: "#FF8906" }}>★ highlight</span>}
                      <span style={{ fontSize: 10, color: "#A7A9BE" }}>{note.date}</span>
                      <button onClick={() => deleteNote(note.id)}
                        style={{ background: "none", border: "none", color: "#A7A9BE", cursor: "pointer", fontSize: 14, padding: 0 }}>×</button>
                    </div>
                  </div>
                  <div style={{ fontSize: 13, lineHeight: 1.5 }}>{note.text}</div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );

  return (
    <div style={styles.app}>
      {view === "dashboard" && <Dashboard />}
      {view === "library" && <Library />}
      {view === "log" && <LogSession />}
      {view === "notes" && <Notes />}

      {toast && <div style={styles.toast}>{toast}</div>}

      <nav style={styles.nav}>
        {[
          { id: "dashboard", label: "Inicio", icon: "◎" },
          { id: "library", label: "Libros", icon: "▤" },
          { id: "log", label: "Sesión", icon: "+" },
          { id: "notes", label: "Notas", icon: "✎" },
        ].map(tab => (
          <button key={tab.id} style={styles.navBtn(view === tab.id)} onClick={() => setView(tab.id)}>
            <div style={{ fontSize: 16, marginBottom: 2 }}>{tab.icon}</div>
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
