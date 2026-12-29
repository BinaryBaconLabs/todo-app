import React, { useRef, useState, useEffect } from "react";
import "./App.css";

const STORAGE_KEY = "todos";
const THEME_STORAGE_KEY = "todo-app-theme";

const MAX_TODO_LENGTH = 200;
const COUNTER_THRESHOLD = 170;

const SHORTCUTS = [
  { key: "n", description: "Focus the new-task input" },
  { key: "/", description: "Focus the search box" },
  { key: "esc", description: "Clear search when focused, or cancel editing" },
  { key: "x", description: "Toggle completion of the focused task" },
  { key: "j", description: "Move the focused task down" },
  { key: "k", description: "Move the focused task up" },
  { key: "d", description: "Delete the focused task" },
  { key: "t", description: "Toggle light and dark mode" },
];

function isTodoArray(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (todo) =>
        todo !== null &&
        typeof todo === "object" &&
        Number.isFinite(todo.id) &&
        typeof todo.text === "string" &&
        typeof todo.completed === "boolean",
    )
  );
}

function makeImportedTodos(importedTodos, existingTodos) {
  const usedIds = new Set(existingTodos.map((todo) => todo.id));

  return importedTodos.map((todo) => {
    let id = todo.id;

    if (usedIds.has(id)) {
      id = Date.now();
      while (usedIds.has(id)) {
        id += 1;
      }
    }

    usedIds.add(id);
    return { ...todo, id };
  });
}

function getInitialTheme() {
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }
  } catch {
    // Fall back to the system preference when storage is unavailable.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

// Parse filter and search query from the URL hash.
function getHashState() {
  const hash = window.location.hash || "";
  const clean = hash.replace(/^#\/?/, "");
  const [filterPart, queryPart] = clean.split("?");
  const filter =
    filterPart === "active" || filterPart === "completed" ? filterPart : "all";

  let query = "";
  if (queryPart) {
    const match = queryPart.match(/(?:^|&)q=([^&]*)/);
    if (match) {
      try {
        query = decodeURIComponent(match[1].replace(/\+/g, " "));
      } catch {
        query = match[1];
      }
    }
  }

  return { filter, query };
}

function App() {
  const [todos, setTodos] = useState(() => {
    try {
      const storedTodos = window.localStorage.getItem(STORAGE_KEY);
      if (!storedTodos) return [];

      const parsedTodos = JSON.parse(storedTodos);

      const validTodos =
        Array.isArray(parsedTodos) &&
        parsedTodos.every(
          (todo) =>
            todo !== null &&
            typeof todo === "object" &&
            typeof todo.id === "number" &&
            typeof todo.text === "string" &&
            typeof todo.completed === "boolean",
        );

      return validTodos ? parsedTodos : [];
    } catch {
      return [];
    }
  });

  const [input, setInput] = useState("");
  const [theme, setTheme] = useState(getInitialTheme);
  const [filter, setFilter] = useState(() => getHashState().filter);
  const [query, setQuery] = useState(() => getHashState().query);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const inputRef = useRef(null);
  const searchRef = useRef(null);
  const importInputRef = useRef(null);
  const [importMessage, setImportMessage] = useState("");
  const [duplicateMessage, setDuplicateMessage] = useState("");
  const todoRefs = useRef({});
  const editInputRef = useRef(null);
    const editingIdRef = useRef(null);
  const [lastDeleted, setlastdeleted] = useState(null);
  const [undoMessage, setUndoMessage] = useState("");
  const [shortcutsPanelOpen, setShortcutsPanelOpen] = useState(false);
  const shortcutsPanelRef = useRef(null);
  const previouslyFocusedRef = useRef(null);

  const timeoutId = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // Keep the app usable if storage is blocked or full.
    }
  }, [todos]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Theme switching still works for the current session.
    }
  }, [theme]);

  const openShortcuts = () => {
    previouslyFocusedRef.current = document.activeElement;
    setShortcutsPanelOpen(true);
  };

  const closeShortcuts = () => {
    setShortcutsPanelOpen(false);
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        ["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) ||
        e.target.isContentEditable
      ) {
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        if (shortcutsPanelOpen) {
          closeShortcuts();
        } else {
          openShortcuts();
        }
        return;
      }

      if (shortcutsPanelOpen) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeShortcuts();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (e.key === "t") {
        e.preventDefault();
        setTheme((currentTheme) =>
          currentTheme === "dark" ? "light" : "dark",
        );
        return;
      }
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current.focus();
      }

      if (e.key === "n") {
        e.preventDefault();
        inputRef.current.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [shortcutsPanelOpen]);

  useEffect(() => {
    if (shortcutsPanelOpen) {
      shortcutsPanelRef.current?.focus();
    } else if (previouslyFocusedRef.current) {
      const element = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      element.focus?.();
    }
  }, [shortcutsPanelOpen]);

  // Sync state to URL hash.
  useEffect(() => {
    if (filter === "all" && !query) {
      if (window.location.hash) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
    } else {
      const queryString = query ? `?q=${encodeURIComponent(query)}` : "";
      const targetHash = `#/${filter}${queryString}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, "", targetHash);
      }
    }
  }, [filter, query]);

  // Keep state in sync with browser navigation and pasted links.
  useEffect(() => {
    const handleHashChange = () => {
      const { filter: nextFilter, query: nextQuery } = getHashState();
      setFilter(nextFilter);
      setQuery(nextQuery);
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const handleInputKeyDown = (e) => {
    if (e.key === "Escape") {
      setInput("");
    }
  };

  const addTodo = (e) => {
    e.preventDefault();

    const text = input.replace(/\s+/g, " ").trim().slice(0, MAX_TODO_LENGTH);
    if (!text) return;

    const alreadyThere = todos.find(
      (todo) =>
        !todo.completed &&
        todo.text.trim().toLowerCase() === text.toLowerCase(),
    );

    if (alreadyThere) {
      setDuplicateMessage("Already on the list.");
      todoRefs.current[alreadyThere.id]?.focus();
      return;
    }

    setDuplicateMessage("");
    setTodos([...todos, { id: Date.now(), text, completed: false }]);

    setInput("");
    inputRef.current.focus();
  };

  const toggleTodo = (id) => {
    setTodos(
      todos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    );
  };

  const undoDelete = () => {
    const prevoiusarray = [...todos];

    lastDeleted.forEach(({ todo, index }) => {
      prevoiusarray.splice(index, 0, todo);
    });

    setTodos(prevoiusarray);
    setlastdeleted(null);
    setUndoMessage("");
    clearTimeout(timeoutId.current);
  };

  const deleteTodo = (id) => {
    if (timeoutId.current) {
      clearTimeout(timeoutId.current);
    }

    const index = todos.findIndex((todo) => todo.id === id);
    const todo = todos[index];

    setlastdeleted([{ todo, index }]);

    setUndoMessage(`Deleted "${todo.text}"`);

    timeoutId.current = setTimeout(() => {
      setlastdeleted(null);
      setUndoMessage("");
    }, 5000);

    setTodos(todos.filter((todo) => todo.id !== id));
  };

  const moveTodo = (id, direction) => {
    setTodos((currentTodos) => {
      const currentIndex = currentTodos.findIndex((todo) => todo.id === id);
      const targetIndex = currentIndex + direction;

      if (
        currentIndex === -1 ||
        targetIndex < 0 ||
        targetIndex >= currentTodos.length
      ) {
        return currentTodos;
      }

      const reorderedTodos = [...currentTodos];
      [reorderedTodos[currentIndex], reorderedTodos[targetIndex]] = [
        reorderedTodos[targetIndex],
        reorderedTodos[currentIndex],
      ];

      return reorderedTodos;
    });
  };

  useEffect(() => {
    if (editingId !== null) {
      editInputRef.current?.select();
    }
  }, [editingId]);

  const startEditing = (todo) => {
    editingIdRef.current = todo.id;
    setEditingId(todo.id);
    setEditText(todo.text);
  };

  const finishEditing = (id, save) => {
    if (editingIdRef.current !== id) {
      return;
    }
    editingIdRef.current = null;
    if (save) {
      const text = editText.replace(/\s+/g, " ").trim().slice(0, MAX_TODO_LENGTH);
      if (text) {
        setTodos(
          todos.map((todo) => (todo.id === id ? { ...todo, text } : todo)),
        );
      } else {
        deleteTodo(id);
      }
    }
    setEditingId(null);
  };

  const handleEditKeyDown = (e, id) => {
    if (e.key === "Escape") {
      finishEditing(id, false);
    } else if (e.key === "Enter") {
      finishEditing(id, true);
    }
  };

  const clearCompleted = () => {
    const deletedTodos = todos
      .map((todo, index) => ({ todo, index }))
      .filter(({ todo }) => todo.completed);

    if (deletedTodos.length > 0) {
      setlastdeleted(deletedTodos);
      clearTimeout(timeoutId.current);
      setUndoMessage(`Cleared ${deletedTodos.length} completed task(s)`);
      timeoutId.current = setTimeout(() => {
        setlastdeleted(null);
        setUndoMessage("");
      }, 5000);
    }
    setTodos(todos.filter((todo) => !todo.completed));
    inputRef.current?.focus();
  };

  const toggleAll = () => {
    const allCompleted = filteredTodos.every((todo) => todo.completed);
    const visibleIds = new Set(filteredTodos.map((todo) => todo.id));
    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        visibleIds.has(todo.id) ? { ...todo, completed: !allCompleted } : todo,
      ),
    );
  };

  const exportTodos = () => {
    const file = new Blob([JSON.stringify(todos, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = "todos.json";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const importTodos = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const importedTodos = JSON.parse(String(reader.result));
        if (!isTodoArray(importedTodos)) {
          throw new Error("Invalid todo data");
        }

        setTodos((currentTodos) =>
          makeImportedTodos(importedTodos, currentTodos),
        );
        setImportMessage("");
      } catch {
        setImportMessage(
          "That file is not a valid todo list. Your current list was kept.",
        );
      }
    };
    reader.onerror = () => {
      setImportMessage(
        "We could not read that file. Your current list was kept.",
      );
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const remaining = todos.filter((todo) => !todo.completed).length;
  const completed = todos.length - remaining;
  useEffect(() => {
    document.title = remaining > 0 ? `(${remaining}) todo-app` : "todo-app";
  }, [remaining]);
  const needle = query.trim().toLowerCase();

  const highlightMatch = (text, searchNeedle) => {
    if (!searchNeedle) return text;

    const matchIndex = text.toLowerCase().indexOf(searchNeedle);
    if (matchIndex === -1) return text;

    return (
      <>
        {text.slice(0, matchIndex)}
        <mark className="match">
          {text.slice(matchIndex, matchIndex + searchNeedle.length)}
        </mark>
        {text.slice(matchIndex + searchNeedle.length)}
      </>
    );
  };
  const todosMatchingFilter = todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });
  const filteredTodos = todosMatchingFilter.filter((todo) =>
    todo.text.toLowerCase().includes(needle),
  );

  return (
    <div className="app">
      <header className="app-header">
        <h1>Todo App</h1>
        <button
          type="button"
          className="theme-toggle"
          onClick={() =>
            setTheme((currentTheme) =>
              currentTheme === "dark" ? "light" : "dark",
            )
          }
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
          <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
        </button>
      </header>

      <form onSubmit={addTodo} className="todo-form">
        <div className="todo-input-group">
          <input
            ref={inputRef}
            type="text"
            maxLength={MAX_TODO_LENGTH}
            onKeyDown={handleInputKeyDown}
            value={input}
            onChange={(e) => {
              setInput(e.target.value.slice(0, MAX_TODO_LENGTH));
              setDuplicateMessage("");
            }}
            placeholder="Add a new task..."
            className="todo-input"
            aria-label="New task"
          />

          {input.length >= COUNTER_THRESHOLD && (
            <span className="character-counter" aria-live="polite">
              {input.length}/{MAX_TODO_LENGTH}
            </span>
          )}
        </div>
        <button type="submit" className="add-btn" disabled={!input.trim()}>
          Add
        </button>
      </form>

      {duplicateMessage && (
        <p className="import-status" role="status">
          {duplicateMessage}
        </p>
      )}

      <div className="todo-filters" role="group" aria-label="Filter todos">
        {[
          { value: "all", label: "All", count: todos.length },
          { value: "active", label: "Active", count: remaining },
          { value: "completed", label: "Completed", count: completed },
        ].map((option) => (
          <button
            key={option.value}
            type="button"
            className={`filter-btn ${filter === option.value ? "active" : ""}`}
            aria-pressed={filter === option.value}
            onClick={() => setFilter(option.value)}
          >
            {option.label}
            {todos.length > 0 && (
              <span className="filter-count" aria-hidden="true">
                ({option.count})
              </span>
            )}
          </button>
        ))}
        <div className="search-wrapper">
          <div style={{ position: "relative" }}>
            <input
              type="search"
              ref={searchRef}
              className="search-input"
              placeholder="Search tasks..."
              aria-label="Search tasks"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuery("");
                  searchRef.current.focus();
                }
              }}
            />

            {query !== "" && (
              <button
                type="button"
                className="clear-search-btn"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  searchRef.current.focus();
                }}
              >
                ×
              </button>
            )}
          </div>
          {query.trim() !== "" && (
            <p className="search-match-count">
              {filteredTodos.length} of {todosMatchingFilter.length} tasks match
            </p>
          )}
        </div>
      </div>

      {lastDeleted && (
        <div className="undo-bar" role="status">
          <span>{undoMessage}</span>
          <button onClick={undoDelete}>Undo</button>
        </div>
      )}

      <ul className="todo-list">
        {filteredTodos.map((todo) => (
          <li
            key={todo.id}
            ref={(el) => {
              todoRefs.current[todo.id] = el;
            }}
            className={`todo-item ${todo.completed ? "completed" : ""}`}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget) return;
              if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

              if (e.key === "x") {
                toggleTodo(todo.id);
              } else if (e.key === "j") {
                e.preventDefault();
                moveTodo(todo.id, 1);
              } else if (e.key === "k") {
                e.preventDefault();
                moveTodo(todo.id, -1);
              } else if (e.key === "d" && !e.repeat) {
                e.preventDefault();
                const neighbor =
                  e.currentTarget.nextElementSibling ||
                  e.currentTarget.previousElementSibling;
                deleteTodo(todo.id);
                (neighbor || inputRef.current).focus();
              }
            }}
          >
            {editingId === todo.id ? (
              <div className="todo-edit-group">
                <input
                  ref={editInputRef}
                  type="text"
                  maxLength={MAX_TODO_LENGTH}
                  className="todo-edit-input"
                  aria-label="Edit task"
                  value={editText}
                  autoFocus
                  onChange={(e) =>
                    setEditText(e.target.value.slice(0, MAX_TODO_LENGTH))
                  }
                  onKeyDown={(e) => handleEditKeyDown(e, todo.id)}
                  onBlur={() => finishEditing(todo.id, true)}
                />

                {editText.length >= COUNTER_THRESHOLD && (
                  <span className="character-counter" aria-live="polite">
                    {editText.length}/{MAX_TODO_LENGTH}
                  </span>
                )}
              </div>
            ) : (
              <span
                onClick={() => toggleTodo(todo.id)}
                onDoubleClick={() => startEditing(todo)}
              >
                {highlightMatch(todo.text, needle)}
              </span>
            )}
            <button
              type="button"
              className="move-btn"
              onClick={() => moveTodo(todo.id, -1)}
              aria-label={`Move ${todo.text} up`}
              disabled={todos.findIndex((item) => item.id === todo.id) === 0}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m18 15-6-6-6 6" />
              </svg>
            </button>

            <button
              type="button"
              className="move-btn"
              onClick={() => moveTodo(todo.id, 1)}
              aria-label={`Move ${todo.text} down`}
              disabled={
                todos.findIndex((item) => item.id === todo.id) ===
                todos.length - 1
              }
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => deleteTodo(todo.id)}
              className="delete-btn"
              aria-label={`Delete ${todo.text}`}
            >
              ×
            </button>
          </li>
        ))}
      </ul>

      {todos.length > 0 && filteredTodos.length === 0 && (
        <p className="empty" role="status">
          {query.trim()
            ? "No tasks match your search."
            : filter === "active"
              ? "No active tasks."
              : "No completed tasks."}
        </p>
      )}

      <div className="todo-footer">
        <div className="todo-footer-summary">
          {todos.length > 0 && (
            <p className="remaining">
              <span>{`${remaining} open, ${completed} completed`}</span>
              {" · "}
              <span>
                {remaining === 0
                  ? "All done!"
                  : `${remaining} of ${todos.length} remaining`}
              </span>
            </p>
          )}

          {filteredTodos.length > 0 && (
            <button
              type="button"
              onClick={toggleAll}
              className="toggle-all-btn"
            >
              {filteredTodos.every((todo) => todo.completed)
                ? "Mark all active"
                : "Complete all"}
            </button>
          )}

          {completed > 0 && (
            <button
              type="button"
              onClick={clearCompleted}
              className="clear-btn"
            >
              Clear completed ({completed})
            </button>
          )}
        </div>

        <div className="todo-data-actions">
          <input
            ref={importInputRef}
            type="file"
            accept="application/json,.json"
            onChange={importTodos}
            hidden
            aria-hidden="true"
            tabIndex={-1}
          />
          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="todo-data-btn"
          >
            Import
          </button>
          <button
            type="button"
            onClick={exportTodos}
            className="todo-data-btn"
            disabled={todos.length === 0}
            title={`Export ${todos.length} todo${todos.length === 1 ? "" : "s"}`}
          >
            Export
          </button>
          <button
            type="button"
            onClick={shortcutsPanelOpen ? closeShortcuts : openShortcuts}
            className="todo-data-btn"
          >
            Shortcuts
          </button>
        </div>
      </div>

      {importMessage && (
        <p className="import-status" role="status">
          {importMessage}
        </p>
      )}

      {todos.length === 0 && (
        <p className="empty" role="status">
          No tasks yet. Add one above!
        </p>
      )}

      {shortcutsPanelOpen && (
        <>
          <div
            className="shortcuts-backdrop"
            aria-hidden="true"
            onClick={closeShortcuts}
          />
          <div
            className="shortcuts-panel"
            role="dialog"
            aria-label="Keyboard shortcuts"
            tabIndex={-1}
            ref={shortcutsPanelRef}
          >
            <div className="shortcuts-header">
              <h2>Keyboard shortcuts</h2>
              <button
                type="button"
                className="shortcuts-close"
                onClick={closeShortcuts}
              >
                Close
              </button>
            </div>
            <ul className="shortcuts-list">
              {SHORTCUTS.map((shortcut) => (
                <li key={shortcut.key}>
                  <span>{shortcut.description}</span>
                  <kbd>{shortcut.key}</kbd>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
