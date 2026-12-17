import React from "react";

export type FilterOption = { label: string; value: string };
export default function FilterBar({ search, onSearchChange, searchPlaceholder = "جستجو…", filters = [], values = {}, onFilterChange, resetLabel = "پاک کردن فیلترها", onReset }: { search?: string; onSearchChange?: (value: string) => void; searchPlaceholder?: string; filters?: { id: string; label: string; options: FilterOption[] }[]; values?: Record<string,string>; onFilterChange?: (id: string, value: string) => void; resetLabel?: string; onReset?: () => void }): React.ReactElement {
  const field: React.CSSProperties = { minWidth: 150, maxWidth: "100%", border: "1px solid #343047", borderRadius: 10, background: "#1c1a2a", color: "#e9e5ff", padding: "10px 12px", font: "12px Tahoma,Arial" };
  return <div dir="rtl" style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", fontFamily: "Tahoma,Arial,sans-serif" }}>
    {onSearchChange && <input type="search" aria-label="جستجو" placeholder={searchPlaceholder} value={search ?? ""} onChange={e => onSearchChange(e.target.value)} style={{ ...field, flex: "1 1 220px" }}/>}
    {filters.map(filter => <label key={filter.id} style={{ display: "flex", alignItems: "center", gap: 7, color: "#928cae", fontSize: 11 }}>{filter.label}<select value={values[filter.id] ?? ""} onChange={e => onFilterChange?.(filter.id,e.target.value)} aria-label={filter.label} style={field}><option value="">همه</option>{filter.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>)}
    {onReset && <button type="button" onClick={onReset} style={{ border: "1px solid #343047", borderRadius: 10, background: "transparent", color: "#aaa5c5", padding: "10px 12px", font: "11px Tahoma,Arial", cursor: "pointer" }}>{resetLabel}</button>}
  </div>;
}