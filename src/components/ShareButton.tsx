import { Share2, Copy, Check } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

export function buildShareUrl(path: string) {
  if (typeof window === "undefined") return path;
  return new URL(path, window.location.origin).toString();
}

export function ShareButton({
  path,
  title,
  text,
  label,
  variant = "ghost",
  size = "sm",
  className,
}: {
  path: string;
  title: string;
  text?: string;
  label?: string;
  variant?: "ghost" | "outline" | "secondary" | "default";
  size?: "sm" | "icon" | "default";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const url = buildShareUrl(path);
  const shareText = text ?? title;

  const canNativeShare = () =>
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const nativeShare = async () => {
    if (canNativeShare()) {
      try {
        await navigator.share({ title, text: shareText, url });
        return true;
      } catch {
        return true; // user cancelled — do not open the menu
      }
    }
    return false;
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Lien copié ✔");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copie impossible");
    }
  };

  const targets = [
    { name: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { name: "X (Twitter)", href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}` },
    { name: "Telegram", href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(shareText)}` },
    { name: "E-mail", href: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${shareText}\n\n${url}`)}` },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={className}
          aria-label="Partager"
          onPointerDown={(e) => {
            if (canNativeShare()) {
              e.preventDefault();
              void nativeShare();
            }
          }}
        >
          <Share2 className={label ? "mr-1 h-4 w-4" : "h-4 w-4"} />
          {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={() => void copy()}>
          {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
          Copier le lien
        </DropdownMenuItem>
        {targets.map((t) => (
          <DropdownMenuItem key={t.name} asChild>
            <a href={t.href} target="_blank" rel="noopener noreferrer">{t.name}</a>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}