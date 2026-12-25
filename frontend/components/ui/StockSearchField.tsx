"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { STOCK_DIRECTORY, getApiBase, searchLocalUniverse, uniqueStocks } from "../../lib/api";
import type { StockOption } from "../../lib/types";

export function StockSearchField({
  label,
  value,
  placeholder,
  onChange,
  onSelect,
  onCustom,
}: {
  label?: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
  onSelect: (stock: StockOption) => void;
  onCustom?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<StockOption[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const query = value.trim().toLowerCase();
    const searchTerm = query.length < 1 ? "nse" : value.trim();
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setSearching(true);
      fetch(`${getApiBase()}/stocks/search?q=${encodeURIComponent(searchTerm)}`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Search unavailable"))))
        .then(async (data) => {
          const localMatches = STOCK_DIRECTORY.filter((s) =>
            `${s.symbol} ${s.name}`.toLowerCase().includes(query)
          ).slice(0, 8);
          if (data?.results?.length) {
            setSuggestions(uniqueStocks(data.results).slice(0, 25));
            return;
          }
          const localUniverse = await searchLocalUniverse(searchTerm);
          setSuggestions(uniqueStocks(localUniverse.length ? localUniverse : localMatches).slice(0, 25));
        })
        .catch(async (error) => {
          if (error.name === "AbortError") return;
          const localUniverse = await searchLocalUniverse(searchTerm);
          const localMatches = STOCK_DIRECTORY.filter((s) =>
            `${s.symbol} ${s.name}`.toLowerCase().includes(query)
          ).slice(0, 8);
          setSuggestions(uniqueStocks(localUniverse.length ? localUniverse : localMatches).slice(0, 25));
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, value]);

  return (
    <div className="stock-search-field" ref={containerRef}>
      {label && <span className="field-label">{label}</span>}
      <div className="stock-search-control">
        <Search size={15} />
        <input
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={placeholder}
          aria-label={label || placeholder}
        />
        {searching && <span className="search-spinner" />}
      </div>
      {open && searching && (
        <div className="stock-results search-status">Searching live instruments…</div>
      )}
      {open && !searching && suggestions.length > 0 && (
        <div className="stock-results">
          {suggestions.map((stock) => (
            <button
              type="button"
              className="stock-result"
              key={`${stock.symbol}-${stock.name}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onSelect(stock);
                setOpen(false);
              }}
            >
              <span>
                <strong>{stock.symbol}</strong>
                <small>{stock.name}</small>
              </span>
              <em>{stock.exchange || stock.sector}</em>
            </button>
          ))}
        </div>
      )}
      {open && !searching && value.trim().length > 1 && suggestions.length === 0 && (
        <div className="stock-results">
          <div className="empty-results">No matching instrument found</div>
          {onCustom && (
            <button
              type="button"
              className="stock-custom-result"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                onCustom(value.trim());
                setOpen(false);
              }}
            >
              <strong>Use “{value.trim().toUpperCase()}” as a custom instrument</strong>
              <small>Works for Indian (.NS / .BO) and US tickers (e.g. AAPL, NVDA).</small>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
