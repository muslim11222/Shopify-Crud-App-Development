import { useEffect, useMemo, useRef, useState } from "react";
import { useActionData, useRouteError } from "react-router";

import { boundary } from "@shopify/shopify-app-react-router/server";

const initialItems = [
  {
    id: 1,
    title: "Sample Task",
    description: "This is sample description",
    status: "open",
    priority: 3,
    dueDate: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function toDateInputValue(value) {
  if (!value) return "";
  const d = new Date(value);
  return d.toISOString().slice(0, 10);
}

const thStyle = {
  textAlign: "left",
  borderBottom: "1px solid var(--p-border-subdued)",
  padding: "10px 8px",
  fontSize: 12,
  opacity: 0.9,
};

const tdStyle = {
  textAlign: "left",
  borderBottom: "1px solid var(--p-border-subdued)",
  padding: "10px 8px",
  fontSize: 13,
};


export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export default function CrudApp() {
  const actionData = useActionData();

  const [items, setItems] = useState(initialItems);
  const nextId = useRef(initialItems.reduce((m, x) => Math.max(m, x.id), 0) + 1);

  const [mode, setMode] = useState("create"); // create | update
  const [editingId, setEditingId] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("open");
  const [priority, setPriority] = useState(3);
  const [dueDate, setDueDate] = useState("");

  const selectedItem = useMemo(() => {
    if (mode !== "update") return null;
    return items.find((x) => x.id === editingId) || null;
  }, [mode, editingId, items]);

  useEffect(() => {
    if (mode === "update" && selectedItem) {
      setTitle(selectedItem.title || "");
      setDescription(selectedItem.description || "");
      setStatus(selectedItem.status || "open");
      setPriority(selectedItem.priority ?? 0);
      setDueDate(toDateInputValue(selectedItem.dueDate));
    }

    if (mode === "create") {
      setEditingId(null);
      setTitle("");
      setDescription("");
      setStatus("open");
      setPriority(3);
      setDueDate("");
    }
  }, [mode, selectedItem]);

  const [error, setError] = useState(null);
  useEffect(() => {
    setError(actionData?.ok === false ? actionData?.error : null);
  }, [actionData]);

  const onSubmitClient = (e) => {
    e.preventDefault();

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();
    const cleanStatus = status;
    const cleanPriority = Math.max(0, Math.min(10, Number(priority)));
    const cleanDueDate = dueDate ? new Date(dueDate) : null;

    if (!cleanTitle) {
      setError("Title is required");
      return;
    }

    setError(null);

    const now = new Date().toISOString();

    if (mode === "create") {
      const created = {
        id: nextId.current++,
        title: cleanTitle,
        description: cleanDescription,
        status: cleanStatus,
        priority: cleanPriority,
        dueDate: cleanDueDate ? cleanDueDate.toISOString() : null,
        createdAt: now,
        updatedAt: now,
      };
      setItems((prev) => [created, ...prev]);
      setMode("create");
      return;
    }

    if (mode === "update") {
      const id = Number(editingId);
      if (!id) {
        setError("Invalid id");
        return;
      }

      setItems((prev) =>
        prev.map((it) => {
          if (it.id !== id) return it;
          return {
            ...it,
            title: cleanTitle,
            description: cleanDescription,
            status: cleanStatus,
            priority: cleanPriority,
            dueDate: cleanDueDate ? cleanDueDate.toISOString() : null,
            updatedAt: now,
          };
        })
      );

      setMode("create");
    }
  };

  const onDelete = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    if (mode === "update" && editingId === id) {
      setMode("create");
    }
  };

  return (
    <s-page heading="CRUD App">
      <s-section heading="Create / Update">
        {error && (
          <div style={{ color: "#b42318", marginBottom: 12 }}>{error}</div>
        )}

        {/* Client-side submit (no DB, no loader/action) */}
        <form onSubmit={onSubmitClient}>
          <s-stack direction="block" gap="base">
            <s-text-field
              name="title"
              label="Title"
              value={title}
              onChange={(e) => setTitle(e.currentTarget.value)}
              required
            />

            <s-text-area
              name="description"
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.currentTarget.value)}
              rows={4}
            />

            <s-select
              name="status"
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.currentTarget.value)}
            >
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </s-select>

            <s-text-field
              name="priority"
              label="Priority (0-10)"
              type="number"
              min={0}
              max={10}
              value={priority}
              onChange={(e) => setPriority(Number(e.currentTarget.value))}
            />

            <s-text-field
              name="dueDate"
              label="Due date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.currentTarget.value)}
            />

            <s-stack direction="inline" gap="base">
              {mode === "create" ? (
                <s-button type="submit">Save</s-button>
              ) : (
                <s-button type="submit">Update</s-button>
              )}

              {mode === "update" && (
                <s-button
                  type="button"
                  variant="tertiary"
                  onClick={() => setMode("create")}
                >
                  Cancel
                </s-button>
              )}
            </s-stack>
          </s-stack>
        </form>
      </s-section>

      <s-section heading="Items">
        {items.length === 0 ? (
          <s-paragraph>No items yet.</s-paragraph>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                minWidth: 860,
              }}
            >
              <thead>
                <tr>
                  <th style={thStyle}>ID</th>
                  <th style={thStyle}>Title</th>
                  <th style={thStyle}>Description</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Priority</th>
                  <th style={thStyle}>Due date</th>
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id}>
                    <td style={tdStyle}>{it.id}</td>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: 600 }}>{it.title}</div>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ opacity: 0.8, maxWidth: 320 }}>
                        {it.description || "-"}
                      </div>
                    </td>
                    <td style={tdStyle}>{it.status}</td>
                    <td style={tdStyle}>{it.priority}</td>
                    <td style={tdStyle}>
                      {it.dueDate ? toDateInputValue(it.dueDate) : "-"}
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <s-button
                          type="button"
                          variant="tertiary"
                          onClick={() => {
                            setEditingId(it.id);
                            setMode("update");
                          }}
                        >
                          Edit
                        </s-button>
                        <s-button
                          type="button"
                          variant="critical"
                          onClick={() => onDelete(it.id)}
                        >
                          Delete
                        </s-button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </s-section>
    </s-page>
  );
}

