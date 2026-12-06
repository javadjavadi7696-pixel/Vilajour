import { useState } from "react";
import { useNavigate } from "react-router-dom";
import DatePicker from "react-multi-date-picker";
import type DateObject from "react-date-object";
import { CITIES } from "../data/villas";
import { useData } from "../lib/data";
import { homeOf } from "../lib/home";
import { useStore } from "../lib/store";
import { faDate, persian, persian_fa, toDateObject } from "../lib/date";
import { faDigits } from "../lib/format";
import { Icon } from "./Icons";

type Props = { compact?: boolean; home?: boolean };

export function DateRange({
  checkIn,
  checkOut,
  onChange,
  className = "",
  fieldClassName = "field-date",
  label,
  placeholder,
}: {
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  className?: string;
  fieldClassName?: string;
  label?: string;
  placeholder?: string;
}) {
  const value = [checkIn, checkOut].filter(Boolean).map((d) => toDateObject(d));
  // تاریخ محلی را بدون تبدیل به UTC می‌فرستیم تا روزِ انتخابی جابه‌جا نشود.
  const isoDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const { search: searchTexts } = useData().settings;
  const labelText = label ?? searchTexts.dateLabel;
  const placeholderText = placeholder ?? searchTexts.datePlaceholder;

  return (
    <DatePicker
      range
      numberOfMonths={1}
      minDate={new Date()}
      value={value}
      calendar={persian}
      locale={persian_fa}
      calendarPosition="bottom-center"
      className={`dp ${className}`}
      inputClass="dp-input"
      containerClassName="dp-container"
      onChange={(selected) => {
        const list: DateObject[] = Array.isArray(selected) ? selected : selected ? [selected] : [];
        if (list.length >= 2) {
          onChange(isoDate(list[0].toDate()), isoDate(list[1].toDate()));
        } else if (list.length === 1) {
          onChange(isoDate(list[0].toDate()), "");
        } else {
          onChange("", "");
        }
      }}
      render={(_value: string, openCalendar: () => void) => (
        <button type="button" className={`field ${fieldClassName}`} onClick={openCalendar}>
          <span className="field-icon">
            <Icon name="calendar" size={18} />
          </span>
          <span className="field-body">
            <span className="field-label">{labelText}</span>
            <span className={`field-value ${checkIn ? "" : "placeholder"}`}>
              {checkIn
                ? `${faDate(checkIn, "D MMMM")}${checkOut ? ` — ${faDate(checkOut, "D MMMM")}` : ""}`
                : placeholderText}
            </span>
          </span>
        </button>
      )}
    />
  );
}

export function GuestsField({
  guests,
  onChange,
  label,
  placeholder = "مسافر",
}: {
  guests: number;
  onChange: (n: number) => void;
  label?: string;
  placeholder?: string;
}) {
  const { search: searchTexts } = useData().settings;

  return (
    <label className="field field-guests">
      <span className="field-icon">
        <Icon name="users" size={18} />
      </span>
      <span className="field-body">
        <span className="field-label">{label ?? searchTexts.guestsLabel}</span>
        <select
          className="field-select"
          value={guests}
          onChange={(e) => onChange(Number(e.target.value))}
        >
          {Array.from({ length: 16 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {faDigits(n)} {placeholder}
            </option>
          ))}
        </select>
      </span>
    </label>
  );
}

export function SearchBox({ compact = false, home = false }: Props) {
  const { search, setSearch } = useStore();
  const settings = useData().settings;
  const { search: searchTexts } = settings;
  const homeSettings = homeOf(settings);
  const destinationLabel = homeSettings.search?.destinationLabel?.text || searchTexts.destination;
  const destinationPlaceholder =
    homeSettings.search?.destinationPlaceholder?.text || searchTexts.destinationPlaceholder;
  const dateLabel = homeSettings.search?.dateLabel?.text || searchTexts.dateLabel;
  const datePlaceholder = homeSettings.search?.datePlaceholder?.text || searchTexts.datePlaceholder;
  const guestsLabel = homeSettings.search?.guestsLabel?.text || searchTexts.guestsLabel;
  const guestsPlaceholder = homeSettings.search?.guestsPlaceholder?.text || "مسافر";
  const buttonText = homeSettings.search?.button?.text || searchTexts.button;
  const [city, setCity] = useState(search.city);
  const [checkIn, setCheckIn] = useState(search.checkIn);
  const [checkOut, setCheckOut] = useState(search.checkOut);
  const [guests, setGuests] = useState(search.guests);
  const navigate = useNavigate();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch({ city, checkIn, checkOut, guests });
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (checkIn) params.set("in", checkIn);
    if (checkOut) params.set("out", checkOut);
    params.set("guests", String(guests));
    navigate(`/search?${params.toString()}`);
  };

  return (
    <form className={`searchbox ${compact ? "compact" : ""} ${home ? "home-search" : ""}`} onSubmit={submit}>
      <label className="field field-destination">
        <span className="field-icon">
          <Icon name="pin" size={18} />
        </span>
        <span className="field-body">
          <span className="field-label">{destinationLabel}</span>
          <input
            className="field-input"
            list="cities"
            placeholder={destinationPlaceholder}
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
        </span>
      </label>
      <datalist id="cities">
        {CITIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>

      <DateRange
        checkIn={checkIn}
        checkOut={checkOut}
        onChange={(a, b) => {
          setCheckIn(a);
          setCheckOut(b);
        }}
        label={dateLabel}
        placeholder={datePlaceholder}
      />

      <GuestsField guests={guests} onChange={setGuests} label={guestsLabel} placeholder={guestsPlaceholder} />

      <button className="btn btn-primary search-submit" type="submit">
        <Icon name="search" size={18} />
        <span>{buttonText}</span>
      </button>
    </form>
  );
}
