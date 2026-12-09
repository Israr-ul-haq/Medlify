"use client";

import { Check, ChevronDown, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItemIndicator, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Option<Value extends string> = {
  value: Value;
  name: string;
  description: string;
  icon: LucideIcon;
  accent?: string;
};

export function OptionPicker<Value extends string>({ label, value, options, onChange }: {
  label: string;
  value: Value;
  options: readonly Option<Value>[];
  onChange: (value: Value) => void;
}) {
  const selected = options.find((option) => option.value === value);
  if (!selected) return null;

  const SelectedIcon = selected.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`${label}: ${selected.name}`}
          className="option-picker group h-auto min-h-16 w-full justify-start gap-3 rounded-xl px-3 py-2.5 text-left"
        >
          <span aria-hidden="true" className="option-picker-icon grid size-9 shrink-0 place-items-center rounded-lg">
            <SelectedIcon />
          </span>
          <span className="grid min-w-0 gap-0.5">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <span className="truncate text-sm font-semibold text-card-foreground">{selected.name}</span>
          </span>
          <ChevronDown aria-hidden="true" className="option-picker-chevron ml-auto shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="option-picker-menu max-h-(--radix-dropdown-menu-content-available-height) w-(--radix-dropdown-menu-trigger-width) max-w-[calc(100vw-1rem)] overflow-y-auto rounded-xl"
      >
        <DropdownMenuRadioGroup value={value} aria-label={label} onValueChange={(next) => {
          const option = options.find((item) => item.value === next);
          if (option) onChange(option.value);
        }}>
          {options.map(({ value: optionValue, name, description, icon: Icon, accent }) => (
            <DropdownMenuRadioItem key={optionValue} value={optionValue} textValue={name} className="option-picker-item">
              <span aria-hidden="true" className="option-picker-icon relative grid size-8 shrink-0 place-items-center rounded-md">
                <Icon className="size-4" />
                {accent && <span className="absolute right-0 bottom-0 size-2 rounded-full ring-1 ring-card" style={{ backgroundColor: accent }} />}
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="break-words font-semibold">{name}</span>
                <span className="break-words text-xs text-muted-foreground">{description}</span>
              </span>
              <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center">
                <DropdownMenuItemIndicator><Check className="size-4 text-primary" /></DropdownMenuItemIndicator>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
