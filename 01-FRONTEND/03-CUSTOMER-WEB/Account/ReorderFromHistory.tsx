import React, { useMemo, useState } from "react";

export type ReorderLine = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  currency: string;
  available: boolean;
  imageUrl?: string;
  optionSummary?: string;
};

export type ReorderHistoryItem = {
  id: string;
  orderNumber: string;
  placedAt: string;
  storeName: string;
  storeId: string;
  status: "completed" | "cancelled" | "refunded";
  lines: ReorderLine[];
};

export type ReorderCartItem = {
  productId: string;
  quantity: number;
  unitPrice: number;
  optionSummary?: string;
};

type Props = {
  orders: ReorderHistoryItem[];
  onReorder: (storeId: string, items: ReorderCartItem[]) => Promise<void> | void;
  onOpenStore?: (storeId: string) => void;
  currency?: string;
  locale?: string;
};

function formatMoney(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
}

export default function ReorderFromHistory({
  orders,
  onReorder,
  onOpenStore,
  currency = "EUR",
  locale = "fa-IR"
}: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(orders[0]?.id || null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [successId, setSuccessId] = useState<string | null>(null);

  const completedOrders = useMemo(
    () => orders.filter(order => order.status === "completed").sort(
      (a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()
    ),
    [orders]
  );

  const quantityFor = (orderId: string, line: ReorderLine) =>
    quantities[`${orderId}:${line.productId}`] ?? line.quantity;

  const setQuantity = (orderId: string, productId: string, value: number) => {
    setQuantities(current => ({
      ...current,
      [`${orderId}:${productId}`]: Math.max(0, Math.min(99, Math.floor(value)))
    }));
    setError("");
  };

  const reorder = async (order: ReorderHistoryItem) => {
    if (busyId) return;
    const items = order.lines
      .filter(line => line.available)
      .map(line => ({
        productId: line.productId,
        quantity: quantityFor(order.id, line),
        unitPrice: line.unitPrice,
        optionSummary: line.optionSummary
      }))
      .filter(line => line.quantity > 0);

    if (items.length === 0) {
      setError("هیچ‌یک از اقلام این سفارش در حال حاضر برای سفارش مجدد موجود نیست.");
      return;
    }

    setError("");
    setSuccessId(null);
    setBusyId(order.id);
    try {
      await onReorder(order.storeId, items);
      setSuccessId(order.id);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "افزودن اقلام به سبد خرید ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  };

  if (completedOrders.length === 0) {
    return (
      <section className="reorder-from-history">
        <h2>سفارش مجدد</h2>
        <p role="status">هنوز سفارش تکمیل‌شده‌ای برای سفارش مجدد وجود ندارد.</p>
      </section>
    );
  }

  return (
    <section className="reorder-from-history" aria-labelledby="reorder-history-title">
      <header className="reorder-from-history__header">
        <div>
          <h2 id="reorder-history-title">سفارش مجدد از تاریخچه</h2>
          <p>اقلام سفارش قبلی را بررسی کنید؛ قیمت و موجودی ممکن است تغییر کرده باشد.</p>
        </div>
        <span>{completedOrders.length} سفارش تکمیل‌شده</span>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="reorder-from-history__orders">
        {completedOrders.map(order => {
          const expanded = expandedId === order.id;
          const availableLines = order.lines.filter(line => line.available);
          const estimatedTotal = availableLines.reduce(
            (sum, line) => sum + line.unitPrice * quantityFor(order.id, line),
            0
          );

          return (
            <article className="reorder-history-card" key={order.id}>
              <button
                type="button"
                className="reorder-history-card__heading"
                aria-expanded={expanded}
                onClick={() => setExpandedId(expanded ? null : order.id)}
              >
                <span>
                  <strong>سفارش #{order.orderNumber}</strong>
                  <small>{order.storeName} · {new Date(order.placedAt).toLocaleDateString(locale)}</small>
                </span>
                <span>{formatMoney(estimatedTotal, currency, locale)} <b>{expanded ? "−" : "+"}</b></span>
              </button>

              {expanded && (
                <div className="reorder-history-card__body">
                  {order.lines.map((line, index) => (
                    <div className={"reorder-history-line" + (!line.available ? " is-unavailable" : "")} key={line.productId + "-" + index}>
                      {line.imageUrl && <img src={line.imageUrl} alt="" loading="lazy" />}
                      <div className="reorder-history-line__info">
                        <strong>{line.name}</strong>
                        {line.optionSummary && <small>{line.optionSummary}</small>}
                        <small>{formatMoney(line.unitPrice, line.currency || currency, locale)} برای هر واحد</small>
                        {!line.available && <span className="reorder-history-line__unavailable">در حال حاضر ناموجود</span>}
                      </div>
                      <label>
                        تعداد
                        <input
                          type="number"
                          min="0"
                          max="99"
                          step="1"
                          disabled={!line.available}
                          value={quantityFor(order.id, line)}
                          onChange={event => setQuantity(order.id, line.productId, Number(event.target.value))}
                        />
                      </label>
                    </div>
                  ))}

                  {availableLines.length !== order.lines.length && (
                    <p className="reorder-history-card__notice">برخی اقلام سفارش قبلی موجود نیستند و به سبد خرید اضافه نمی‌شوند.</p>
                  )}

                  <footer>
                    {onOpenStore && <button type="button" className="button-secondary" onClick={() => onOpenStore(order.storeId)}>مشاهده فروشگاه</button>}
                    <button type="button" disabled={busyId === order.id || availableLines.length === 0} onClick={() => void reorder(order)}>
                      {busyId === order.id ? "در حال افزودن..." : "افزودن اقلام به سبد"}
                    </button>
                  </footer>
                  {successId === order.id && <p className="form-success" role="status">اقلام موجود به سبد خرید اضافه شدند.</p>}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
