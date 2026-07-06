import { useEffect, useRef } from "react";
import QRCode from "qrcode";
import { type Ticket, ticketPayload } from "@/lib/tickets";

export function TicketQR({ ticket, size = 180 }: { ticket: Ticket; size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvasRef.current) return;
    QRCode.toCanvas(canvasRef.current, ticketPayload(ticket), {
      width: size,
      margin: 1,
      color: { dark: "#000000", light: "#ffffff" },
    }).catch(() => {});
  }, [ticket, size]);

  return (
    <div className={`inline-flex flex-col items-center gap-2 rounded-xl border p-3 ${ticket.used ? "border-muted bg-muted/40 opacity-60" : "border-accent/40 bg-white"}`}>
      <canvas ref={canvasRef} width={size} height={size} className={ticket.used ? "grayscale" : ""} />
      <div className="text-center">
        <div className="font-mono text-lg font-bold tracking-widest text-black">{ticket.code}</div>
        <div className="text-[10px] uppercase tracking-wide text-neutral-500">
          {ticket.used ? "utilisé" : "valide"} · {ticket.priceEUR} €
        </div>
      </div>
    </div>
  );
}