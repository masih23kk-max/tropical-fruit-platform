import React, { useMemo } from "react";

export type DeliverySlotOption = {
  id: string;
  date: string;
  startsAt: string;
  endsAt: string;
  remainingCapacity: number;
  deliveryFee?: number;
  isAvailable?: boolean;
  unavailableReason?: string;
};

type Props = {
  slots: DeliverySlotOption[];
  selectedDate: string;
  selectedSlotId: string;
  currency?: string;
  locale?: string;
  onDateChange: (date: string) => void;
  onSlotSelect: (slot: DeliverySlotOption) => void;
  expressEnabled?: boolean;
  expressSelected?: boolean;
  expressFee?: number;
  onExpressChange?: (selected: boolean) => void;
  minimumDate?: string;
  maximumDate?: string;
  disabled?: boolean;
};

function formatMoney(amount: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
}

function safeDateLabel(value: string, locale: string) {
  const date = new Date(value + "T12:00:00");
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(date);
}

export default function DeliverySlotSelector({
  slots,
  selectedDate,
  selectedSlotId,
  currency = "EUR",
  locale = "fa-IR",
  onDateChange,
  onSlotSelect,
  expressEnabled = false,
  expressSelected = false,
  expressFee = 0,
  onExpressChange,
  minimumDate,
  maximumDate,
  disabled = false
}: Props) {
  const dates = useMemo(() => Array.from(new Set(slots.map(slot => slot.date))).sort(), [slots]);
  const dateSlots = useMemo(() => slots
    .filter(slot => slot.date === selectedDate)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt)), [slots, selectedDate]);
  const selectedSlot = dateSlots.find(slot => slot.id === selectedSlotId);
  const availableCount = dateSlots.filter(slot => slot.isAvailable !== false && slot.remainingCapacity > 0).length;

  return (
    <section className="delivery-slot-selector" aria-labelledby="delivery-slot-title">
      <header className="delivery-slot-selector__header">
        <div>
          <h2 id="delivery-slot-title">انتخاب زمان تحویل</h2>
          <p>روز و بازه زمانی مناسب برای دریافت سفارش را انتخاب کنید.</p>
        </div>
        <span className="delivery-slot-selector__availability">{availableCount} بازه در دسترس</span>
      </header>

      <label className="delivery-slot-selector__date">
        <span>تاریخ تحویل</span>
        <select
          value={selectedDate}
          onChange={event => onDateChange(event.target.value)}
          disabled={disabled || dates.length === 0}
          required
        >
          {dates.length === 0 && <option value="">زمانی تعریف نشده است</option>}
          {dates.map(date => <option key={date} value={date}>{safeDateLabel(date, locale)}</option>)}
        </select>
      </label>

      {dateSlots.length === 0 ? (
        <div className="delivery-slot-selector__empty" role="status">
          برای این تاریخ بازه تحویلی ثبت نشده است. تاریخ دیگری را انتخاب کنید.
        </div>
      ) : (
        <div className="delivery-slot-selector__grid" role="group" aria-label="بازه‌های تحویل">
          {dateSlots.map(slot => {
            const available = slot.isAvailable !== false && slot.remainingCapacity > 0;
            const selected = slot.id === selectedSlotId;
            return (
              <button
                key={slot.id}
                type="button"
                className={"delivery-slot-selector__option" + (selected ? " is-selected" : "") + (!available ? " is-unavailable" : "")}
                aria-pressed={selected}
                disabled={disabled || !available}
                onClick={() => onSlotSelect(slot)}
              >
                <strong>{slot.startsAt} تا {slot.endsAt}</strong>
                {available ? (
                  <span>{slot.remainingCapacity} ظرفیت باقی‌مانده</span>
                ) : (
                  <span>{slot.unavailableReason || "ظرفیت تکمیل شده"}</span>
                )}
                {(slot.deliveryFee || 0) > 0 && <small>هزینه ارسال: {formatMoney(slot.deliveryFee || 0, currency, locale)}</small>}
              </button>
            );
          })}
        </div>
      )}

      {expressEnabled && onExpressChange && (
        <label className="delivery-slot-selector__express">
          <input
            type="checkbox"
            checked={expressSelected}
            disabled={disabled}
            onChange={event => onExpressChange(event.target.checked)}
          />
          <span>
            <strong>ارسال فوری</strong>
            <small>با فعال‌سازی این گزینه، سفارش در اولویت آماده‌سازی قرار می‌گیرد.</small>
          </span>
          <b>{expressFee > 0 ? "+" + formatMoney(expressFee, currency, locale) : "بدون هزینه اضافه"}</b>
        </label>
      )}

      {selectedSlot && (
        <p className="delivery-slot-selector__summary" aria-live="polite">
          زمان انتخاب‌شده: {safeDateLabel(selectedSlot.date, locale)}، {selectedSlot.startsAt} تا {selectedSlot.endsAt}
        </p>
      )}
      {!selectedSlotId && <p className="delivery-slot-selector__hint">برای ادامه، یک بازه زمانی در دسترس انتخاب کنید.</p>}
    </section>
  );
}
