import React, { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:4000";

async function api(path, { method = "GET", body, token } = {}) {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    throw { status: res.status, body: data };
  }
  return data;
}

function App() {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState(localStorage.getItem("todo_token") || "");
  const [todos, setTodos] = useState([]);
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [status, setStatus] = useState("Ready");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      loadTodos();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleAuthSubmit(e) {
    e.preventDefault();
    if (!username || !password) {
      setStatus("Username and password required");
      return;
    }
    setLoading(true);
    setStatus("Processing...");
    try {
      const path = mode === "login" ? "/auth/login" : "/auth/register";
      const data = await api(path, {
        method: "POST",
        body: { username, password },
      });
      const t = data.token;
      setToken(t);
      localStorage.setItem("todo_token", t);
      setStatus(mode === "login" ? "Logged in" : "Registered & logged in");
      setPassword("");
      await loadTodos();
    } catch (err) {
      console.error(err);
      const msg =
        (err.body && err.body.error) ||
        (typeof err.body === "string" ? err.body : "Auth failed");
      setStatus(`Error: ${msg}`);
    } finally {
      setLoading(false);
    }
  }

  async function loadTodos() {
    if (!token) return;
    setLoading(true);
    setStatus("Loading todos...");
    try {
      const data = await api("/todos", { token });
      setTodos(data);
      setStatus(`Loaded ${data.length} todo(s)`);
    } catch (err) {
      console.error(err);
      setStatus("Failed to load todos");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateTodo(e) {
    e.preventDefault();
    if (!newTitle.trim()) {
      setStatus("Title required");
      return;
    }
    setLoading(true);
    try {
      await api("/todos", {
        method: "POST",
        token,
        body: { title: newTitle, description: newDesc },
      });
      setNewTitle("");
      setNewDesc("");
      setStatus("Created todo");
      await loadTodos();
    } catch (err) {
      console.error(err);
      setStatus("Failed to create todo");
    } finally {
      setLoading(false);
    }
  }

  async function toggleTodo(todo) {
    setLoading(true);
    try {
      await api(`/todos/${todo.id}`, {
        method: "PUT",
        token,
        body: { completed: !todo.completed },
      });
      setStatus("Updated todo");
      await loadTodos();
    } catch (err) {
      console.error(err);
      setStatus("Failed to update todo");
    } finally {
      setLoading(false);
    }
  }

  async function deleteTodo(todo) {
    if (!window.confirm(`Delete todo "${todo.title}"?`)) return;
    setLoading(true);
    try {
      await api(`/todos/${todo.id}`, {
        method: "DELETE",
        token,
      });
      setStatus("Deleted todo");
      await loadTodos();
    } catch (err) {
      console.error(err);
      setStatus("Failed to delete todo");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    setToken("");
    localStorage.removeItem("todo_token");
    setTodos([]);
    setStatus("Logged out");
  }

  const isAuth = Boolean(token);

  return (
    <div className="App">
      <div className="app-card">
        <header className="app-header">
          <h1>Todo App</h1>
          <div className="api-info">
            <span className="api-label">API:</span>
            <span className="api-url">{API_BASE_URL}</span>
          </div>
        </header>

        <div className="status">
          <strong>Status:</strong> {status}
          {loading && <span className="status-dot"> • Loading…</span>}
        </div>

        {!isAuth ? (
          <section className="auth-section">
            <div className="tabs">
              <button
                className={mode === "login" ? "tab active" : "tab"}
                onClick={() => setMode("login")}
              >
                Login
              </button>
              <button
                className={mode === "register" ? "tab active" : "tab"}
                onClick={() => setMode("register")}
              >
                Register
              </button>
            </div>

            <form className="auth-form" onSubmit={handleAuthSubmit}>
              <label>
                Username
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="your username"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="******"
                />
              </label>
              <button type="submit" disabled={loading}>
                {mode === "login" ? "Login" : "Register"}
              </button>
            </form>
          </section>
        ) : (
          <>
            <section className="top-bar">
              <div className="user-info">
                Logged in (token stored in localStorage)
              </div>
              <button className="secondary" onClick={logout}>
                Logout
              </button>
            </section>

            <section className="todo-section">
              <h2>Create Todo</h2>
              <form className="todo-form" onSubmit={handleCreateTodo}>
                <label>
                  Title
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Buy milk"
                  />
                </label>
                <label>
                  Description (optional)
                  <input
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="2 litres, low fat"
                  />
                </label>
                <button type="submit" disabled={loading}>
                  Add Todo
                </button>
              </form>

              <div className="todo-list-header">
                <h2>Your Todos</h2>
                <button className="secondary small" onClick={loadTodos}>
                  Refresh
                </button>
              </div>

              {todos.length === 0 ? (
                <p className="empty">No todos yet. Add one!</p>
              ) : (
                <ul className="todo-list">
                  {todos.map((t) => (
                    <li key={t.id} className="todo-item">
                      <label className="todo-main">
                        <input
                          type="checkbox"
                          checked={!!t.completed}
                          onChange={() => toggleTodo(t)}
                        />
                        <div className="todo-texts">
                          <span
                            className={
                              t.completed ? "todo-title completed" : "todo-title"
                            }
                          >
                            {t.title}
                          </span>
                          {t.description && (
                            <span className="todo-desc">{t.description}</span>
                          )}
                          <span className="todo-meta">
                            ID: {t.id} •{" "}
                            {new Date(t.created_at).toLocaleString()}
                          </span>
                        </div>
                      </label>
                      <button
                        className="danger small"
                        onClick={() => deleteTodo(t)}
                      >
                        Delete
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
