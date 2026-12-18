import React, { useEffect, useMemo, useState } from "react";

export type StoreOrderStatus = "pending" | "preparing" | "ready" | "completed" | "cancelled";

export interface StoreOrder {
  id: string;
  customer: string;
  itemsSummary: string;
  total: number;
  pickupTime: string;
  status: StoreOrderStatus;
  express: boolean;
}

const labels: Record<StoreOrderStatus, string> = {
  pending: "جدید",
  preparing: "در حال آماده‌سازی",
  ready: "آماده تحویل",
  completed: "تحویل‌شده",
  cancelled: "لغو‌شده"
};

const money = (value: number) =>
  new Intl.NumberFormat("fa-IR").format(value) + " تومان";

type Props = {
  orders?: StoreOrder[];
  onStatusChange?: (id: string, status: StoreOrderStatus) => Promise<void> | void;
};

export default function StoreOrderQueue({ orders = [], onStatusChange }: Props) {
  const [rows, setRows] = useState<StoreOrder[]>(orders);
  const [filter, setFilter] = useState<StoreOrderStatus | "all">("all");
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const [error, setError] = useState("");

  // Keep the queue in sync with the API-backed parent; never inject sample orders.
  useEffect(() => {
    setRows(orders);
  }, [orders]);

  const visible = useMemo(
    () => rows.filter(order => filter === "all" || order.status === filter),
    [rows, filter]
  );

  const update = async (id: string, status: StoreOrderStatus) => {
    const current = rows.find(order => order.id === id);
    if (!current || current.status === status || busyIds.includes(id)) return;

    setError("");
    setBusyIds(ids => [...ids, id]);
    setRows(previous => previous.map(order => order.id === id ? { ...order, status } : order));

    try {
      await onStatusChange?.(id, status);
    } catch (reason) {
      setRows(previous => previous.map(order => order.id === id ? current : order));
      setError(reason instanceof Error ? reason.message : "تغییر وضعیت سفارش ثبت نشد. دوباره تلاش کنید.");
    } finally {
      setBusyIds(ids => ids.filter(item => item !== id));
    }
  };

  return (
    <section dir="rtl" className="rounded-2xl border border-white/10 bg-[#171525] p-5 text-white">
      <header className="flex flex-wrap justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">صف سفارش‌ها</h2>
          <p className="text-sm text-white/50">مدیریت آماده‌سازی و زمان تحویل</p>
        </div>
        <select
          value={filter}
          onChange={event => setFilter(event.target.value as StoreOrderStatus | "all")}
          className="rounded-xl border border-white/10 bg-[#211f32] p-2"
          aria-label="فیلتر وضعیت سفارش"
        >
          <option value="all">همه سفارش‌ها</option>
          {Object.entries(labels).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </header>

      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}

      <div className="mt-4 space-y-3">
        {visible.map(order => (
          <article key={order.id} className="rounded-xl border border-white/10 bg-white/[.03] p-4">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <b>{order.id} · {order.customer}</b>
                <p className="mt-1 text-sm text-white/55">{order.itemsSummary}</p>
              </div>
              <div className="text-left">
                <b>{money(order.total)}</b>
                {order.express && <p className="text-xs text-orange-200">سفارش فوری</p>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-cyan-200">زمان تحویل: {order.pickupTime || "تعیین نشده"}</span>
              <select
                value={order.status}
                disabled={busyIds.includes(order.id)}
                onChange={event => void update(order.id, event.target.value as StoreOrderStatus)}
                className="rounded-lg border border-white/10 bg-[#211f32] p-2 text-sm disabled:opacity-50"
                aria-label={"وضعیت سفارش " + order.id}
              >
                {Object.entries(labels).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </article>
        ))}
      </div>

      {visible.length === 0 && <p className="py-8 text-center text-white/50">سفارشی وجود ندارد.</p>}
    </section>
  );
}
