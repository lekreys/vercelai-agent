'use client';
import { useEffect, useMemo, useReducer, useState } from 'react';
import type { AppState, Filter, Todo } from '@/lib/types';

const STORAGE_KEY = 'todos-v1';
const nowISO = () => new Date().toISOString();
const makeId = () => Math.random().toString(36).slice(2, 10);

type Action =
  | { type: 'ADD'; title: string }
  | { type: 'TOGGLE'; id: string }
  | { type: 'EDIT'; id: string; title: string }
  | { type: 'REMOVE'; id: string }
  | { type: 'CLEAR_COMPLETED' }
  | { type: 'SET_FILTER'; filter: Filter }
  | { type: 'HYDRATE'; state: AppState };

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD': {
      const title = action.title.trim();
      if (!title) return state;
      const next: Todo = {
        id: makeId(),
        title,
        done: false,
        createdAt: nowISO(),
      };
      return { ...state, todos: [next, ...state.todos] };
    }
    case 'TOGGLE': {
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.id ? { ...t, done: !t.done, updatedAt: nowISO() } : t
        ),
      };
    }
    case 'EDIT': {
      const title = action.title.trim();
      if (!title) return state;
      return {
        ...state,
        todos: state.todos.map((t) =>
          t.id === action.id ? { ...t, title, updatedAt: nowISO() } : t
        ),
      };
    }
    case 'REMOVE': {
      return { ...state, todos: state.todos.filter((t) => t.id !== action.id) };
    }
    case 'CLEAR_COMPLETED': {
      return { ...state, todos: state.todos.filter((t) => !t.done) };
    }
    case 'SET_FILTER': {
      return { ...state, filter: action.filter };
    }
    case 'HYDRATE': {
      return action.state;
    }
    default:
      return state;
  }
}

const defaultState: AppState = { todos: [], filter: 'all' };

function loadFromStorage(): AppState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.todos)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function TodoApp() {
  // Hindari hydration mismatch
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [state, dispatch] = useReducer(reducer, defaultState);

  // Hydrate dari localStorage saat mount
  useEffect(() => {
    const stored = loadFromStorage();
    if (stored) dispatch({ type: 'HYDRATE', state: stored });
  }, []);

  // Persist ke localStorage saat state berubah
  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, mounted]);

  // Sinkronisasi antar-tab
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const incoming = JSON.parse(e.newValue) as AppState;
          if (incoming) dispatch({ type: 'HYDRATE', state: incoming });
        } catch {}
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const { todos, filter } = state;

  const filtered = useMemo(() => {
    switch (filter) {
      case 'active':
        return todos.filter((t) => !t.done);
      case 'completed':
        return todos.filter((t) => t.done);
      default:
        return todos;
    }
  }, [todos, filter]);

  const leftCount = useMemo(() => todos.filter((t) => !t.done).length, [todos]);

  if (!mounted) return null;

  return (
    <div className="card">
      <h1>Todo (LocalStorage)</h1>

      <AddForm onAdd={(title) => dispatch({ type: 'ADD', title })} />

      <div className="toolbar">
        <div className="leftCount">{leftCount} item left</div>
        <FilterTabs
          active={filter}
          onChange={(f) => dispatch({ type: 'SET_FILTER', filter: f })}
        />
      </div>

      <ul className="list">
        {filtered.map((todo) => (
          <TodoRow
            key={todo.id}
            todo={todo}
            onToggle={() => dispatch({ type: 'TOGGLE', id: todo.id })}
            onRemove={() => dispatch({ type: 'REMOVE', id: todo.id })}
            onEdit={(title) => dispatch({ type: 'EDIT', id: todo.id, title })}
          />
        ))}
        {filtered.length === 0 && (
          <li className="empty">Tidak ada tugas untuk filter ini.</li>
        )}
      </ul>

      <div className="footer">
        <button
          onClick={() => dispatch({ type: 'CLEAR_COMPLETED' })}
          className="btn"
        >
          Clear completed
        </button>
        <div style={{ display: 'flex', gap: 8 }}>
          <ExportButton state={state} />
          <ImportButton
            onImport={(incoming) => dispatch({ type: 'HYDRATE', state: incoming })}
          />
        </div>
      </div>
    </div>
  );
}

function AddForm({ onAdd }: { onAdd: (title: string) => void }) {
  const [title, setTitle] = useState('');
  return (
    <form
      className="addForm"
      onSubmit={(e) => {
        e.preventDefault();
        onAdd(title);
        setTitle('');
      }}
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Tambah todo..."
        type="text"
      />
      <button className="addBtn" type="submit">Add</button>
    </form>
  );
}

function FilterTabs({
  active,
  onChange,
}: {
  active: Filter;
  onChange: (f: Filter) => void;
}) {
  const tabs: Filter[] = ['all', 'active', 'completed'];
  return (
    <div className="tabs">
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={`tabBtn ${active === t ? 'active' : ''}`}
          type="button"
        >
          {t}
        </button>
      ))}
    </div>
  );
}

function TodoRow({
  todo,
  onToggle,
  onRemove,
  onEdit,
}: {
  todo: Todo;
  onToggle: () => void;
  onRemove: () => void;
  onEdit: (title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(todo.title);

  useEffect(() => setDraft(todo.title), [todo.title]);

  return (
    <li className="row">
      <input
        type="checkbox"
        checked={todo.done}
        onChange={onToggle}
        aria-label="done"
      />

      {editing ? (
        <form
          style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}
          onSubmit={(e) => {
            e.preventDefault();
            onEdit(draft);
            setEditing(false);
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            style={{ flex: 1, border: '1px solid #d1d5db', borderRadius: 8, padding: '6px 8px' }}
            autoFocus
          />
          <button className="btn" type="submit">Save</button>
          <button className="btn" type="button" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', justifyContent: 'space-between' }}>
          <span className={`title ${todo.done ? 'done' : ''}`}>{todo.title}</span>
          <div className="rowActions">
            <button className="btn" type="button" onClick={() => setEditing(true)}>
              Edit
            </button>
            <button className="btn" type="button" onClick={onRemove}>
              Delete
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function ExportButton({ state }: { state: AppState }) {
  return (
    <button
      className="btn"
      type="button"
      onClick={() => {
        const blob = new Blob([JSON.stringify(state, null, 2)], {
          type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'todos.json';
        a.click();
        URL.revokeObjectURL(url);
      }}
    >
      Export JSON
    </button>
  );
}

function ImportButton({ onImport }: { onImport: (s: AppState) => void }) {
  return (
    <label className="btn" style={{ cursor: 'pointer' }}>
      Import JSON
      <input
        type="file"
        accept="application/json"
        style={{ display: 'none' }}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const text = await file.text();
            const parsed = JSON.parse(text) as AppState;
            if (parsed && Array.isArray(parsed.todos) && parsed.filter) {
              onImport(parsed);
            } else {
              alert('File tidak valid');
            }
          } catch {
            alert('Gagal membaca file');
          }
        }}
      />
    </label>
  );
}
