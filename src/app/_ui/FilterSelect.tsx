"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

type Option<T extends string> = { value: T; label: string };

export function FilterSelect<T extends string>({
  label,
  caption,
  value,
  options,
  onChange,
  disabled,
  className,
}: {
  label: string;
  caption?: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const search = useRef({ text: "", time: 0 });
  const [highlight, setHighlight] = useState<number | null>(null);
  const selected = options.findIndex((option) => option.value === value);
  const open = !disabled && highlight !== null && options.length > 0;
  const active = Math.min(highlight ?? 0, options.length - 1);
  const optionId = (index: number) => `${id}-option-${index}`;

  useLayoutEffect(() => {
    const button = trigger.current;
    const popup = list.current;
    if (!open || !button || !popup) return;
    popup.showPopover?.();

    const place = (event?: Event) => {
      if (event?.target === popup) return;
      const anchor = button.getBoundingClientRect();
      const margin = 8;
      const gap = 6;
      const maxHeight = 456;
      const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
      const viewportHeight = window.innerHeight;
      if (anchor.bottom <= 0 || anchor.top >= viewportHeight) {
        setHighlight(null);
        return;
      }
      const width = Math.min(viewportWidth - 2 * margin, Math.max(208, anchor.width));
      popup.style.width = `${width}px`;
      const below = viewportHeight - anchor.bottom - gap - margin;
      const above = anchor.top - gap - margin;
      const desiredHeight = Math.min(maxHeight, popup.scrollHeight + 2);
      const flip = below < desiredHeight && above > below;
      popup.style.maxHeight = `${Math.max(0, Math.min(maxHeight, flip ? above : below))}px`;
      popup.style.left = `${Math.max(margin, Math.min(anchor.left, viewportWidth - width - margin))}px`;
      popup.style.top = `${flip ? anchor.top - gap - popup.offsetHeight : anchor.bottom + gap}px`;
    };

    const dismissOutside = (event: Event) => {
      const path = event.composedPath();
      if (!path.includes(button) && !path.includes(popup)) setHighlight(null);
    };

    place();
    document.addEventListener("pointerdown", dismissOutside, true);
    document.addEventListener("focusin", dismissOutside);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { capture: true, passive: true });
    return () => {
      if (popup.hidePopover && popup.matches(":popover-open")) popup.hidePopover();
      document.removeEventListener("pointerdown", dismissOutside, true);
      document.removeEventListener("focusin", dismissOutside);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, options.length]);

  useLayoutEffect(() => {
    const popup = list.current;
    const item = popup?.children[active] as HTMLElement | undefined;
    if (!open || !popup || !item) return;
    if (item.offsetTop < popup.scrollTop) {
      popup.scrollTop = item.offsetTop - 4;
    } else if (item.offsetTop + item.offsetHeight > popup.scrollTop + popup.clientHeight) {
      popup.scrollTop = item.offsetTop + item.offsetHeight - popup.clientHeight + 4;
    }
  }, [open, active]);

  function choose(index: number) {
    const option = options[index];
    if (option && option.value !== value) onChange(option.value);
    setHighlight(null);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!options.length) return;
    switch (event.key) {
      case "Escape":
        if (!open) return;
        event.stopPropagation();
        setHighlight(null);
        break;
      case "Tab":
        setHighlight(null);
        return;
      case "Enter":
      case " ":
        if (!open) return; // Native button activation opens the list.
        choose(active);
        break;
      case "ArrowDown":
        setHighlight(open ? Math.min(active + 1, options.length - 1) : Math.max(0, selected));
        break;
      case "ArrowUp":
        setHighlight(open ? Math.max(0, active - 1) : selected >= 0 ? selected : options.length - 1);
        break;
      case "Home":
        setHighlight(0);
        break;
      case "End":
        setHighlight(options.length - 1);
        break;
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
        const now = Date.now();
        const text = (now - search.current.time < 600 ? search.current.text : "") + event.key.toLocaleLowerCase("ru");
        search.current = { text, time: now };
        const prefix = [...text].every((letter) => letter === text[0]) ? text[0] : text;
        const start = (open ? active : selected) + (prefix.length > 1 ? 0 : 1);
        for (let offset = 0; offset < options.length; offset++) {
          const index = (start + offset + options.length) % options.length;
          if (options[index].label.toLocaleLowerCase("ru").startsWith(prefix)) {
            setHighlight(index);
            break;
          }
        }
        break;
      }
    }
    event.preventDefault();
  }

  return (
    <div className={`ui-select${className ? ` ${className}` : ""}`}>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={label}
        aria-describedby={`${id}-value`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? optionId(active) : undefined}
        disabled={disabled || !options.length}
        className="ui-select__trigger"
        onKeyDown={onKeyDown}
        onClick={() => setHighlight(open ? null : Math.max(0, selected))}
      >
        <span className="ui-select__text">
          {caption ? <span className="ui-select__caption">{caption}</span> : null}
          <span className="ui-select__value" id={`${id}-value`}>{options[selected]?.label ?? label}</span>
        </span>
        <svg className="ui-select__chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open ? (
        <div className="ui-popover ui-select__list" id={id} ref={list} popover="manual" role="listbox" aria-label={label}>
          {options.map((option, index) => (
            <div
              key={option.value}
              id={optionId(index)}
              className="ui-popover-item ui-select__option"
              role="option"
              aria-selected={index === selected}
              data-highlighted={index === active || undefined}
              onPointerMove={(event) => {
                if (event.pointerType === "mouse") setHighlight(index);
              }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span>{option.label}</span>
              {index === selected ? (
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" aria-hidden="true">
                  <path d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
