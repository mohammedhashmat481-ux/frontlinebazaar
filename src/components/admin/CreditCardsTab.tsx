"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { ArrowDown, ArrowUp, CreditCard as CardIcon, Pencil, Plus, Trash2, Upload } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Modal,
  Skeleton,
} from "@/components/ui";
import type { AdminCreditCardRecord } from "./types";

export interface CreditCardsTabProps {
  csrfToken: string;
  onToast: (message: string, type?: "success" | "error") => void;
  onUnauthorized: () => void;
}

export function CreditCardsTab({
  csrfToken,
  onToast,
  onUnauthorized,
}: CreditCardsTabProps) {
  const [items, setItems] = useState<AdminCreditCardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCreditCardRecord | null>(null);
  const [confirmSampleItem, setConfirmSampleItem] = useState<AdminCreditCardRecord | null>(null);

  const [cardName, setCardName] = useState("");
  const [bankName, setBankName] = useState("");
  const [joiningFee, setJoiningFee] = useState("");
  const [annualFee, setAnnualFee] = useState("");
  const [benefit1, setBenefit1] = useState("");
  const [benefit2, setBenefit2] = useState("");
  const [benefit3, setBenefit3] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageKey, setImageKey] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/credit-cards", { cache: "no-store" });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as { ok?: boolean; items?: AdminCreditCardRecord[] };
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
    setCardName("");
    setBankName("");
    setJoiningFee("");
    setAnnualFee("");
    setBenefit1("");
    setBenefit2("");
    setBenefit3("");
    setImageUrl(null);
    setImageKey(null);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (item: AdminCreditCardRecord) => {
    setEditing(item);
    setCardName(item.cardName);
    setBankName(item.bankName);
    setJoiningFee(item.joiningFee);
    setAnnualFee(item.annualFee);
    setBenefit1(item.benefit1);
    setBenefit2(item.benefit2);
    setBenefit3(item.benefit3);
    setImageUrl(item.imageUrl);
    setImageKey(item.imageKey);
    setIsActive(item.isActive);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/uploads", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
        body: formData,
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        file?: { url: string; key: string };
        error?: string;
      };
      if (!res.ok || !data.ok || !data.file) {
        onToast(data.error || "Image upload failed.", "error");
        return;
      }
      setImageUrl(data.file.url);
      setImageKey(data.file.key);
      onToast("Image uploaded.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/credit-cards/${editing.id}`
        : "/api/admin/credit-cards";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({
          cardName,
          bankName,
          joiningFee,
          annualFee,
          benefit1,
          benefit2,
          benefit3,
          imageUrl,
          imageKey,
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
        onToast(data.error || "Failed to save credit card.", "error");
        return;
      }
      setModalOpen(false);
      onToast(editing ? "Credit card updated." : "Credit card added.");
      await load();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item: AdminCreditCardRecord, confirmedSample = false) => {
    if (!item.isActive && item.isSample && !confirmedSample) {
      setConfirmSampleItem(item);
      return;
    }

    const res = await fetch(`/api/admin/credit-cards/${item.id}`, {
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
      onToast(!item.isActive ? "Credit card activated." : "Credit card hidden.");
      await load();
    }
  };

  const handleDelete = async (item: AdminCreditCardRecord) => {
    if (!window.confirm(`Delete "${item.cardName}"? Its uploaded image will also be removed.`)) {
      return;
    }
    const res = await fetch(`/api/admin/credit-cards/${item.id}`, {
      method: "DELETE",
      headers: { "X-CSRF-Token": csrfToken },
    });
    if (res.status === 401) {
      onUnauthorized();
      return;
    }
    if (res.ok) {
      onToast("Credit card deleted.");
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

    const res = await fetch("/api/admin/credit-cards/reorder", {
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
          <h2 className="text-xl font-bold text-[#0F172A]">Partner Credit Cards</h2>
          <p className="text-sm text-[#475569]">
            Manage partner bank cards, fees, 3 benefits, and card images.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Credit Card
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No credit cards yet"
          description="Add a partner bank credit card to display it on the public Credit Cards page."
          action={<Button onClick={openCreate}>Add Credit Card</Button>}
        />
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <Card key={item.id} padding="sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.cardName}
                        className="h-full w-full object-contain p-1"
                      />
                    ) : (
                      <CardIcon className="h-6 w-6 text-slate-400" aria-hidden="true" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#0F172A]">{item.cardName}</h3>
                      <Badge variant="primary">{item.bankName}</Badge>
                      <Badge variant={item.isActive ? "success" : "neutral"}>
                        {item.isActive ? "Active" : "Hidden"}
                      </Badge>
                      {item.isSample && <Badge variant="warning">Sample</Badge>}
                    </div>
                    <p className="text-xs text-[#475569]">
                      Joining: {item.joiningFee} · Annual: {item.annualFee}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={idx === 0}
                    aria-label={`Move ${item.cardName} up`}
                    onClick={() => void moveItem(idx, -1)}
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={idx === items.length - 1}
                    aria-label={`Move ${item.cardName} down`}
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
                    aria-label={`Delete ${item.cardName}`}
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
        title={editing ? "Edit Credit Card" : "Add Credit Card"}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Card Name"
              required
              value={cardName}
              onChange={(e) => setCardName(e.target.value)}
            />
            <Input
              label="Partner Bank Name"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
            <Input
              label="Joining Fee"
              required
              value={joiningFee}
              onChange={(e) => setJoiningFee(e.target.value)}
            />
            <Input
              label="Annual Fee"
              required
              value={annualFee}
              onChange={(e) => setAnnualFee(e.target.value)}
            />
          </div>

          <Input
            label="Benefit 1"
            required
            value={benefit1}
            onChange={(e) => setBenefit1(e.target.value)}
          />
          <Input
            label="Benefit 2"
            required
            value={benefit2}
            onChange={(e) => setBenefit2(e.target.value)}
          />
          <Input
            label="Benefit 3"
            required
            value={benefit3}
            onChange={(e) => setBenefit3(e.target.value)}
          />

          {/* Image upload */}
          <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-sm font-semibold text-[#0F172A]">
              Card Image (JPG, PNG, or WebP, max 2 MB)
            </p>
            {imageUrl && (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Card preview"
                  className="h-16 w-24 rounded-lg border border-[#E2E8F0] bg-white object-contain p-1"
                />
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setImageUrl(null);
                    setImageKey(null);
                  }}
                >
                  Remove Image
                </Button>
              </div>
            )}
            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[10px] border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-slate-50">
              <Upload className="h-4 w-4" aria-hidden="true" />
              {uploading ? "Uploading..." : "Upload Card Image"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={(e) => void handleImageUpload(e)}
                className="sr-only"
              />
            </label>
          </div>

          <Checkbox
            label="Visible on public Credit Cards page"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving || uploading}>
              Save Card
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm activating sample card */}
      <Modal
        open={Boolean(confirmSampleItem)}
        onClose={() => setConfirmSampleItem(null)}
        title="Activate Sample Credit Card?"
      >
        <p className="text-sm text-[#475569]">
          <strong>{confirmSampleItem?.cardName}</strong> is marked as <strong>Sample</strong>{" "}
          data. Replace it with real partner details first, or confirm if you want to show it
          publicly now.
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
