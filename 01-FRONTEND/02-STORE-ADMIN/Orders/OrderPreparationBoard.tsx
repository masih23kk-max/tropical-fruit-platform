import React, { useMemo, useState } from "react";

export type PreparationStatus = "new" | "preparing" | "ready";
export type PreparationOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  itemSummary: string;
  pickupAt?: string;
  createdAt: string;
  status: PreparationStatus;
  express?: boolean;
  note?: string;
};

type Props = {
  orders: PreparationOrder[];
  onStatusChange: (orderId: string, nextStatus: PreparationStatus) => Promise<void> | void;
  onOpenOrder?: (order: PreparationOrder) => void;
};

const columns: { id: PreparationStatus; title: string; next?: PreparationStatus }[] = [
  { id: "new", title: "سفارش‌های جدید", next: "preparing" },
  { id: "preparing", title: "در حال آماده‌سازی", next: "ready" },
  { id: "ready", title: "آماده تحویل" }
];

export default function OrderPreparationBoard({ orders, onStatusChange, onOpenOrder }: Props) {
  const [query, setQuery] = useState("");
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return orders;
    return orders.filter(order =>
      [order.orderNumber, order.customerName, order.itemSummary].some(value => value.toLocaleLowerCase().includes(term))
    );
  }, [orders, query]);

  const moveOrder = async (order: PreparationOrder, next: PreparationStatus) => {
    if (pendingIds.includes(order.id)) return;
    setPendingIds(current => [...current, order.id]);
    try {
      await onStatusChange(order.id, next);
    } finally {
      setPendingIds(current => current.filter(id => id !== order.id));
    }
  };

  return (
    <section className="order-preparation-board" aria-label="تخته آماده‌سازی سفارش‌ها">
      <header className="order-preparation-board__header">
        <div><h2>تخته آماده‌سازی</h2><p>سفارش‌ها را در مسیر آماده‌سازی و تحویل مدیریت کنید.</p></div>
        <label>جستجوی سفارش<input value={query} onChange={event => setQuery(event.target.value)} placeholder="شماره یا نام مشتری…" /></label>
      </header>
      <div className="order-preparation-board__columns">
        {columns.map(column => {
          const columnOrders = filtered.filter(order => order.status === column.id).sort((a, b) => {
            if (a.express !== b.express) return a.express ? -1 : 1;
            return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          });
          return (
            <section className="order-preparation-board__column" key={column.id} aria-labelledby={`preparation-${column.id}`}>
              <header><h3 id={`preparation-${column.id}`}>{column.title}</h3><span>{columnOrders.length}</span></header>
              {columnOrders.map(order => (
                <article className={`preparation-order-card${order.express ? " preparation-order-card--express" : ""}`} key={order.id}>
                  <div className="preparation-order-card__top"><strong>#{order.orderNumber}</strong>{order.express && <span>فوری</span>}</div>
                  <p>{order.customerName}</p>
                  <p className="preparation-order-card__items">{order.itemSummary}</p>
                  {order.pickupAt && <time dateTime={order.pickupAt}>تحویل: {new Date(order.pickupAt).toLocaleString()}</time>}
                  {order.note && <p className="preparation-order-card__note">یادداشت: {order.note}</p>}
                  <footer>
                    {onOpenOrder && <button type="button" onClick={() => onOpenOrder(order)}>جزئیات</button>}
                    {column.next && <button type="button" disabled={pendingIds.includes(order.id)} onClick={() => void moveOrder(order, column.next!)}>{pendingIds.includes(order.id) ? "در حال ثبت…" : column.next === "preparing" ? "شروع آماده‌سازی" : "علامت‌گذاری آماده"}</button>}
                  </footer>
                </article>
              ))}
              {columnOrders.length === 0 && <p className="order-preparation-board__empty">سفارشی در این مرحله نیست.</p>}
            </section>
          );
        })}
      </div>
    </section>
  );
}
