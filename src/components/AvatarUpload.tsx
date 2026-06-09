import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";

interface Props {
  value?: string;
  fallback?: string; // emoji
  onChange: (dataUrl: string) => void;
  onFile?: (file: File) => void;
  size?: number;
}

export function AvatarUpload({ value, fallback = "🎤", onChange, onFile, size = 96 }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const handle = (file: File) => {
    setError("");
    if (!file.type.startsWith("image/")) return setError("Format image requis.");
    if (file.size > 2 * 1024 * 1024) return setError("Image max 2 Mo.");
    onFile?.(file);
    const r = new FileReader();
    r.onload = () => onChange(String(r.result));
    r.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="group relative overflow-hidden rounded-full border-2 border-border bg-card transition-all hover:border-accent"
        style={{ width: size, height: size }}
      >
        {value ? (
          <img src={value} alt="Avatar" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-accent/10 text-3xl">{fallback}</div>
        )}
        <div className="absolute inset-0 grid place-items-center bg-background/60 opacity-0 transition-opacity group-hover:opacity-100">
          <Camera className="h-5 w-5" />
        </div>
      </button>
      {value && (
        <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive">
          <X className="h-3 w-3" /> Retirer
        </button>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])}
      />
    </div>
  );
}