
"use client";

import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import { api, getUser } from "../../lib/api";

export default function Resources() {
  const [items, setItems] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const u = getUser();

  async function load() {
    const data = await api("/resources");
    setItems(data);
  }

  useEffect(() => {
    load().catch((err: any) => {
      console.error("Resource loading error:", err);
    });
  }, []);

  async function add(e: any) {
    e.preventDefault();

    // IMPORTANT: Capture form before async API call
    const form = e.currentTarget as HTMLFormElement;

    const f = new FormData(form);

    setLoading(true);
    setMessage("");

    try {
      await api("/resources", {
        method: "POST",
        body: JSON.stringify({
          title: f.get("title"),
          description: f.get("description"),
          url: f.get("url"),
          type: f.get("type"),
          skills: String(f.get("skills") || "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean),
        }),
      });

      // Reset using captured form reference
      form.reset();

      setMessage("Resource shared successfully!");

      // Refresh resource list
      await load();

    } catch (err: any) {
      console.error("Resource upload error:", err);
      alert(err.message || "Failed to share resource");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="layout">
      <Sidebar />

      <main className="main">
        <h1>Learning Resources</h1>

        <p className="muted">
          Discover resources shared by experienced mentors.
        </p>

        {u?.role === "mentor" && (
          <form
            className="card formgrid"
            onSubmit={add}
            style={{ margin: "20px 0" }}
          >
            <div>
              <label className="label">Title</label>
              <input
                className="input"
                name="title"
                required
              />
            </div>

            <div>
              <label className="label">Type</label>
              <select className="select" name="type">
                <option value="article">article</option>
                <option value="video">video</option>
                <option value="course">course</option>
                <option value="project">project</option>
              </select>
            </div>

            <div className="full">
              <label className="label">URL</label>
              <input
                className="input"
                name="url"
                type="url"
                required
              />
            </div>

            <div className="full">
              <label className="label">Description</label>
              <input
                className="input"
                name="description"
              />
            </div>

            <div className="full">
              <label className="label">Skills</label>
              <input
                className="input"
                name="skills"
                placeholder="React, JavaScript"
              />
            </div>

            {message && (
              <p className="full" style={{ color: "green" }}>
                {message}
              </p>
            )}

            <button
              className="btn full"
              type="submit"
              disabled={loading}
            >
              {loading ? "Sharing..." : "Share Resource"}
            </button>
          </form>
        )}

        <div className="grid grid2">
          {items.map((x) => (
            <div className="card" key={x._id}>
              <span className="tag">{x.type}</span>

              <h3>{x.title}</h3>

              <p className="muted">{x.description}</p>

              <p className="muted">
                By {x.mentor?.name}
              </p>

              <a
                className="btn secondary"
                href={x.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open Resource
              </a>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
