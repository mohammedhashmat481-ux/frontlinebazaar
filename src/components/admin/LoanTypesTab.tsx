"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { LOAN_ICON_OPTIONS } from "@/lib/icons";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
} from "@/components/ui";
import type { AdminLoanTypeRecord } from "./types";

export interface LoanTypesTabProps {
  csrfToken: string;
  onToast: (message: string, type?: "success" | "error") => void;
  onUnauthorized: () => void;
}

export function LoanTypesTab({
  csrfToken,
  onToast,
  onUnauthorized,
}: LoanTypesTabProps) {
  const [items, setItems] = useState<AdminLoanTypeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminLoanTypeRecord | null>(null);
  const [confirmSampleItem, setConfirmSampleItem] = useState<AdminLoanTypeRecord | null>(null);

  const [name, setName] = useState("");
  const [iconKey, setIconKey] = useState("wallet");
  const [shortDescription, setShortDescription] = useState("");
  const [startingRate, setStartingRate] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/loan-types", { cache: "no-store" });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; items?: AdminLoanTypeRecord[] };
      if (res.ok && data.ok) setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [onUnauthorized]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setIconKey("wallet");
    setShortDescription("");
    setStartingRate("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (item: AdminLoanTypeRecord) => {
    setEditing(item);
    setName(item.name);
    setIconKey(item.iconKey);
    setShortDescription(item.shortDescription);
    setStartingRate(item.startingRate || "");
    setIsActive(item.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/loan-types/${editing.id}`
        : "/api/admin/loan-types";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({
          name,
          iconKey,
          shortDescription,
          startingRate: startingRate.trim() || null,
          isActive,
          isSample: false,
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onToast(data.error || "Failed to save loan type.", "error");
        return;
      }
      setModalOpen(false);
      onToast(editing ? "Loan type updated." : "Loan type added.");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: AdminLoanTypeRecord, confirmedSample = false) => {
    if (!item.isActive && item.isSample && !confirmedSample) {
      setConfirmSampleItem(item);
      return;
    }

    const res = await fetch(`/api/admin/loan-types/${item.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      onToast(!item.isActive ? "Loan type activated." : "Loan type hidden.");
      await load();
    }
  };

  const handleDelete = async (item: AdminLoanTypeRecord) => {
    if (!window.confirm(`Delete "${item.name}"? Existing leads keep a snapshot of the name.`)) {
      return;
    }
    const res = await fetch(`/api/admin/loan-types/${item.id}`, {
      method: "DELETE",
      headers: { "X-CSRF-Token": csrfToken },
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      onToast("Loan type deleted.");
      await load();
    }
  };

  const moveItem = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setItems(next);

    const res = await fetch("/api/admin/loan-types/reorder", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify({ orderedIds: next.map((i) => i.id) }),
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      onToast("Order updated.");
    } else {
      await load();
    }
  };

  if (loading) {
    return <Skeleton className="h-64 rounded-2xl" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A]">Loan Types</h2>
          <p className="text-sm text-[#475569]">
            Add, edit, hide, or reorder loan categories shown on the home page.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Loan Type
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No loan types yet"
          description="Add your first loan category to display it on the public Loans page."
          action={<Button onClick={openCreate}>Add Loan Type</Button>}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <Card key={item.id} padding="sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#0F172A]">{item.name}</h3>
                    <Badge variant={item.isActive ? "success" : "neutral"}>
                      {item.isActive ? "Active" : "Hidden"}
                    </Badge>
                    {item.isSample && <Badge variant="warning">Sample</Badge>}
                    {item.startingRate && (
                      <Badge variant="primary">From {item.startingRate}</Badge>
                    )}
                  </div>
                  <p className="text-sm text-[#475569]">{item.shortDescription}</p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={idx === 0}
                    aria-label={`Move ${item.name} up`}
                    onClick={() => void moveItem(idx, -1)}
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={idx === items.length - 1}
                    aria-label={`Move ${item.name} down`}
                    onClick={() => void moveItem(idx, 1)}
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void toggleActive(item)}
                  >
                    {item.isActive ? "Hide" : "Show"}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => openEdit(item)}>
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => void handleDelete(item)}
                  >
                    <Trash2 className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Loan Type" : "Add Loan Type"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Loan Type Name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Select
            label="Icon"
            options={LOAN_ICON_OPTIONS.map((o) => ({ value: o.key, label: o.label }))}
            value={iconKey}
            onChange={(e) => setIconKey(e.target.value)}
          />
          <Input
            label="Short Description"
            required
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
          />
          <Input
            label="Starting Rate (optional)"
            placeholder="Leave blank to hide rate on public card"
            value={startingRate}
            onChange={(e) => setStartingRate(e.target.value)}
          />
          <Checkbox
            label="Visible on public Loans page"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm activating sample item */}
      <Modal
        open={Boolean(confirmSampleItem)}
        onClose={() => setConfirmSampleItem(null)}
        title="Activate Sample Loan Type?"
      >
        <p className="text-sm text-[#475569]">
          <strong>{confirmSampleItem?.name}</strong> is still marked as{" "}
          <strong>Sample</strong> data. Edit it with real details before publishing, or
          confirm if you want to show it publicly now.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirmSampleItem(null)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              const target = confirmSampleItem;
              setConfirmSampleItem(null);
              if (target) void toggleActive(target, true);
            }}
          >
            Activate Anyway
          </Button>
        </div>
      </Modal>
    </div>
  );
}
