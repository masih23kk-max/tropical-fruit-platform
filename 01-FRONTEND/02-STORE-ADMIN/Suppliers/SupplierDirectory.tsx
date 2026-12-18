import React, { useMemo, useState } from "react";

export type StoreSupplier = {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email?: string;
  address?: string;
  categories: string[];
  paymentTerms?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
};

export type SupplierInput = Omit<StoreSupplier, "id" | "createdAt">;

type Props = {
  suppliers: StoreSupplier[];
  onCreate: (input: SupplierInput) => Promise<void> | void;
  onUpdate: (id: string, input: SupplierInput) => Promise<void> | void;
  onArchive: (id: string) => Promise<void> | void;
  availableCategories?: string[];
};

const emptyForm: SupplierInput = {
  name: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  categories: [],
  paymentTerms: "",
  notes: "",
  isActive: true
};

export default function SupplierDirectory({
  suppliers,
  onCreate,
  onUpdate,
  onArchive,
  availableCategories = ["میوه تازه", "ظروف و بسته‌بندی", "تزئینات", "خشکبار", "ملزومات"]
}: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "archived">("active");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SupplierInput>(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const filtered = useMemo(() => suppliers
    .filter(supplier => status === "all" || supplier.isActive === (status === "active"))
    .filter(supplier => {
      const term = query.trim().toLocaleLowerCase();
      return !term || [
        supplier.name,
        supplier.contactName,
        supplier.phone,
        supplier.email || "",
        ...supplier.categories
      ].some(value => value.toLocaleLowerCase().includes(term));
    })
    .sort((a, b) => a.name.localeCompare(b.name)), [suppliers, status, query]);

  const updateForm = <K extends keyof SupplierInput,>(key: K, value: SupplierInput[K]) => {
    setForm(current => ({ ...current, [key]: value }));
  };

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const startEdit = (supplier: StoreSupplier) => {
    const input: SupplierInput = {
      name: supplier.name,
      contactName: supplier.contactName,
      phone: supplier.phone,
      email: supplier.email || "",
      address: supplier.address || "",
      categories: [...supplier.categories],
      paymentTerms: supplier.paymentTerms || "",
      notes: supplier.notes || "",
      isActive: supplier.isActive
    };
    setEditingId(supplier.id);
    setForm(input);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const toggleCategory = (category: string, checked: boolean) => {
    updateForm("categories", checked
      ? Array.from(new Set([...form.categories, category]))
      : form.categories.filter(item => item !== category));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    const name = form.name.trim();
    const contactName = form.contactName.trim();
    const phone = form.phone.replace(/[\s()-]/g, "");

    if (name.length < 2) return setError("نام تأمین‌کننده را وارد کنید.");
    if (contactName.length < 2) return setError("نام شخص مسئول را وارد کنید.");
    if (!/^\+?[0-9]{7,16}$/.test(phone)) return setError("شماره تماس معتبر وارد کنید.");
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return setError("نشانی ایمیل معتبر نیست.");
    }
    if (form.categories.length === 0) return setError("حداقل یک دسته تأمین را انتخاب کنید.");

    const payload: SupplierInput = {
      ...form,
      name,
      contactName,
      phone,
      email: form.email?.trim() || "",
      address: form.address?.trim() || "",
      notes: form.notes?.trim() || "",
      paymentTerms: form.paymentTerms?.trim() || ""
    };

    setBusy(true);
    try {
      if (editingId) await onUpdate(editingId, payload);
      else await onCreate(payload);
      setSuccess(editingId ? "اطلاعات تأمین‌کننده به‌روزرسانی شد." : "تأمین‌کننده جدید ثبت شد.");
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره اطلاعات تأمین‌کننده ناموفق بود.");
    } finally {
      setBusy(false);
    }
  };

  const archive = async (supplier: StoreSupplier) => {
    if (busy) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await onArchive(supplier.id);
      setSuccess("وضعیت تأمین‌کننده به‌روزرسانی شد.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "تغییر وضعیت تأمین‌کننده انجام نشد.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="supplier-directory" aria-labelledby="supplier-directory-title">
      <header className="supplier-directory__header">
        <div><h2 id="supplier-directory-title">دفتر تأمین‌کنندگان</h2><p>اطلاعات فروشندگان مواد اولیه و ملزومات فروشگاه را مدیریت کنید.</p></div>
        <button type="button" onClick={startCreate}>افزودن تأمین‌کننده</button>
      </header>

      <div className="supplier-directory__toolbar">
        <label>جستجو<input value={query} onChange={event => setQuery(event.target.value)} placeholder="نام، مسئول، تلفن یا دسته..." /></label>
        <label>وضعیت<select value={status} onChange={event => setStatus(event.target.value as typeof status)}><option value="active">فعال</option><option value="archived">بایگانی‌شده</option><option value="all">همه</option></select></label>
        <span>{filtered.length} تأمین‌کننده</span>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}

      {showForm && (
        <form className="supplier-directory__form" onSubmit={submit}>
          <div className="supplier-directory__form-heading">
            <h3>{editingId ? "ویرایش تأمین‌کننده" : "ثبت تأمین‌کننده جدید"}</h3>
            <button type="button" className="button-secondary" disabled={busy} onClick={() => setShowForm(false)}>بستن</button>
          </div>
          <div className="supplier-directory__form-grid">
            <label>نام مجموعه<input value={form.name} onChange={event => updateForm("name", event.target.value)} maxLength={120} required /></label>
            <label>نام شخص مسئول<input value={form.contactName} onChange={event => updateForm("contactName", event.target.value)} maxLength={100} required /></label>
            <label>شماره تماس<input type="tel" value={form.phone} onChange={event => updateForm("phone", event.target.value)} required /></label>
            <label>ایمیل<input type="email" value={form.email || ""} onChange={event => updateForm("email", event.target.value)} /></label>
            <label className="supplier-directory__wide">نشانی<input value={form.address || ""} onChange={event => updateForm("address", event.target.value)} maxLength={300} /></label>
            <label>شرایط پرداخت<input value={form.paymentTerms || ""} onChange={event => updateForm("paymentTerms", event.target.value)} maxLength={120} placeholder="مثلاً تسویه هفتگی" /></label>
            <label className="supplier-directory__wide">یادداشت<textarea value={form.notes || ""} onChange={event => updateForm("notes", event.target.value)} rows={3} maxLength={1000} /></label>
          </div>
          <fieldset>
            <legend>دسته‌های تأمین</legend>
            {availableCategories.map(category => (
              <label key={category}><input type="checkbox" checked={form.categories.includes(category)} onChange={event => toggleCategory(category, event.target.checked)} /> {category}</label>
            ))}
          </fieldset>
          <label><input type="checkbox" checked={form.isActive} onChange={event => updateForm("isActive", event.target.checked)} /> تأمین‌کننده فعال باشد</label>
          <button type="submit" disabled={busy}>{busy ? "در حال ذخیره..." : "ذخیره تأمین‌کننده"}</button>
        </form>
      )}

      <div className="supplier-directory__table-wrap">
        <table>
          <thead><tr><th>تأمین‌کننده</th><th>مسئول و تماس</th><th>دسته‌ها</th><th>شرایط پرداخت</th><th>وضعیت</th><th>اقدامات</th></tr></thead>
          <tbody>
            {filtered.map(supplier => (
              <tr key={supplier.id}>
                <td><strong>{supplier.name}</strong><small>{supplier.address || "نشانی ثبت نشده"}</small></td>
                <td>{supplier.contactName}<small>{supplier.phone}{supplier.email ? " · " + supplier.email : ""}</small></td>
                <td>{supplier.categories.map(category => <span className="supplier-category-tag" key={category}>{category}</span>)}</td>
                <td>{supplier.paymentTerms || "—"}</td>
                <td>{supplier.isActive ? "فعال" : "بایگانی‌شده"}</td>
                <td>
                  <button type="button" onClick={() => startEdit(supplier)}>ویرایش</button>
                  <button type="button" disabled={busy} onClick={() => void archive(supplier)}>{supplier.isActive ? "بایگانی" : "تغییر وضعیت"}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && <p className="supplier-directory__empty">تأمین‌کننده‌ای مطابق فیلترها پیدا نشد.</p>}
      </div>
      <footer>بایگانی تأمین‌کننده باید سوابق خرید قبلی را حفظ کند و به‌معنای حذف تراکنش‌ها یا اسناد انبار نیست.</footer>
    </section>
  );
}
