"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { adminApi, ApiError } from "@/lib/apiClient";
import { Modal } from "@/components/dashboard/Modal";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";

interface Article {
  id: string;
  title: string;
  category: string;
  problem: string;
  solution: string;
  isPublished: boolean;
}

export default function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  function load() {
    setLoading(true);
    adminApi
      .get<{ articles: Article[] }>("/seed-articles")
      .then((data) => setArticles(data.articles))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handleDelete(id: string) {
    await adminApi.delete(`/seed-articles/${id}`);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold text-text">Knowledge base</h1>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <Plus size={16} /> New article
        </button>
      </div>

      {loading ? (
        <div className="mt-6 text-sm text-text-muted">Loading articles…</div>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {articles.map((a) => (
            <div key={a.id} className="rounded-rlz border border-border bg-surface p-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs text-text-muted">{a.category}</span>
                  <h3 className="mt-1.5 font-medium text-text">{a.title}</h3>
                  <p className="mt-1 text-sm text-text-muted">{a.problem}</p>
                </div>
                <button type="button" onClick={() => handleDelete(a.id)} aria-label="Delete article" className="text-text-muted hover:text-danger">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateArticleModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}
    </div>
  );
}

function CreateArticleModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({ title: "", category: "", problem: "", solution: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await adminApi.post("/seed-articles", { ...form, tags: [], isPublished: true });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="New knowledge base article" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormError message={error} />
        <FormField id="title" label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <FormField id="category" label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text">Problem</label>
          <textarea
            value={form.problem}
            onChange={(e) => setForm({ ...form, problem: e.target.value })}
            rows={3}
            className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text">Solution</label>
          <textarea
            value={form.solution}
            onChange={(e) => setForm({ ...form, solution: e.target.value })}
            rows={4}
            className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
          />
        </div>
        <button type="submit" disabled={loading} className="rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {loading ? "Publishing…" : "Publish article"}
        </button>
      </form>
    </Modal>
  );
}
