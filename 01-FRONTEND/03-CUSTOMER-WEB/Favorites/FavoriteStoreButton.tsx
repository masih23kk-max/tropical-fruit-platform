import React, { useEffect, useState } from "react";

type Props = {
  storeId: string;
  storeName: string;
  isFavorite: boolean;
  onToggle: (storeId: string, nextValue: boolean) => Promise<void> | void;
  disabled?: boolean;
};

export default function FavoriteStoreButton({ storeId, storeName, isFavorite, onToggle, disabled = false }: Props) {
  const [favorite, setFavorite] = useState(isFavorite);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => setFavorite(isFavorite), [isFavorite]);

  const toggle = async () => {
    if (pending || disabled) return;
    const previous = favorite;
    const next = !previous;
    setFavorite(next);
    setPending(true);
    setError("");
    try {
      await onToggle(storeId, next);
    } catch (reason) {
      setFavorite(previous);
      setError(reason instanceof Error ? reason.message : "ذخیره علاقه‌مندی انجام نشد.");
    } finally {
      setPending(false);
    }
  };

  return <div className="favorite-store-control">
    <button
      type="button"
      onClick={toggle}
      disabled={disabled || pending}
      aria-pressed={favorite}
      aria-label={favorite ? `حذف ${storeName} از علاقه‌مندی‌ها` : `افزودن ${storeName} به علاقه‌مندی‌ها`}
      title={favorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
    >
      <span aria-hidden="true">{favorite ? "♥" : "♡"}</span>
      <span>{favorite ? "ذخیره‌شده" : "افزودن به علاقه‌مندی‌ها"}</span>
      {pending && <span aria-live="polite">در حال ذخیره…</span>}
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
  </div>;
}
