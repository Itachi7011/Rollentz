import Link from "next/link";
import { RolloutMark } from "@/components/RolloutMark";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="rollentz-auth-shell flex min-h-screen flex-col items-center justify-center gap-8 bg-bg px-4 py-12">
      <Link href="/" className="flex items-center gap-2">
        <RolloutMark size={28} />
        <span className="font-display text-xl font-semibold text-text">Rollentz</span>
      </Link>

      <div className="w-full max-w-md rounded-rlz border border-border bg-surface p-8 shadow-sm">{children}</div>

      <ThemeSwitcher />
    </div>
  );
}
