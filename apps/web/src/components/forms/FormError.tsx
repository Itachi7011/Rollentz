import { AlertCircle } from "lucide-react";

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div className="rollentz-form-error flex items-start gap-2 rounded-[8px] border border-danger/30 bg-danger/10 px-3 py-2.5 text-sm text-danger">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
