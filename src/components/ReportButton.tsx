import { useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useSlam, type ReportTarget } from "@/lib/slamStore";

const REASONS = [
  "Contenu haineux ou discriminatoire",
  "Harcèlement ou menaces",
  "Contenu sexuel ou choquant",
  "Plagiat / vol de texte",
  "Spam ou arnaque",
  "Autre",
];

export function ReportButton({
  targetType,
  targetId,
  label,
  variant = "icon",
}: {
  targetType: ReportTarget;
  targetId: string;
  label?: string;
  variant?: "icon" | "text";
}) {
  const { currentUser, reportContent } = useSlam();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  if (!currentUser) return null;

  const submit = () => {
    if (reportContent(targetType, targetId, reason, details)) {
      toast.success("Signalement transmis à la modération. Merci.");
      setOpen(false);
      setDetails("");
    }
  };

  return (
    <>
      {variant === "icon" ? (
        <Button
          variant="ghost"
          size="icon"
          aria-label="Signaler"
          title="Signaler"
          onClick={() => setOpen(true)}
        >
          <Flag className="h-4 w-4" />
        </Button>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
        >
          <Flag className="h-3 w-3" /> {label ?? "Signaler"}
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Signaler ce contenu</DialogTitle>
            <DialogDescription>
              Les signalements sont examinés par l'équipe de modération VerSlam.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Motif</Label>
              <Select value={reason} onValueChange={setReason}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {REASONS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Précisions (facultatif)</Label>
              <Textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
            <Button onClick={submit} className="bg-accent-gradient text-accent-foreground">Envoyer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}