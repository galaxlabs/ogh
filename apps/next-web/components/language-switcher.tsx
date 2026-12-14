"use client";

import { useLanguage, type Language } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Check, ChevronDown, Globe } from "lucide-react";

const OPTIONS: { value: Language; label: string; region: string }[] = [
  { value: "en", label: "English", region: "Global" },
  { value: "ur", label: "اردو", region: "پاکستان" },
  { value: "ar", label: "العربية", region: "عربي" },
  { value: "hi", label: "हिन्दी", region: "भारत" },
  { value: "es", label: "Español", region: "ES / LATAM" },
];

export function LanguageSwitcher() {
  const { currentLanguage, setLanguage } = useLanguage();
  const active = OPTIONS.find((opt) => opt.value === currentLanguage) || OPTIONS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs font-medium"
          aria-label="Select interface language"
        >
          <Globe className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{active.label}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {OPTIONS.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onClick={() => setLanguage(option.value)}
            className="flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex flex-col">
              <span className="font-medium">{option.label}</span>
              <span className="text-[11px] text-muted-foreground">{option.region}</span>
            </div>
            {currentLanguage === option.value && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
