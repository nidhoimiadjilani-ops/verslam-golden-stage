import { Languages } from "lucide-react";
import { LOCALES, LOCALE_FLAG, LOCALE_LABEL, useI18n, type Locale } from "@/lib/i18n";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function LanguageSwitcher({ full = false }: { full?: boolean }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <Select value={locale} onValueChange={(v) => setLocale(v as Locale)}>
      <SelectTrigger
        aria-label={t("Langue")}
        className={full ? "w-full" : "h-8 w-[68px] gap-1 px-2"}
      >
        {full ? (
          <SelectValue />
        ) : (
          <>
            <Languages className="h-3.5 w-3.5 shrink-0" />
            <span className="text-xs font-semibold uppercase">{locale}</span>
          </>
        )}
      </SelectTrigger>
      <SelectContent>
        {LOCALES.map((l) => (
          <SelectItem key={l} value={l}>
            {LOCALE_FLAG[l]} {LOCALE_LABEL[l]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
