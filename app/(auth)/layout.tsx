import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { Wordmark } from "@/components/chat/mojo";
import { Preview } from "@/components/chat/preview";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="auth-studio">
      <section className="auth-panel">
        <Link
          className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          href="/"
        >
          <ArrowLeftIcon size={16} />
          Back to the house
        </Link>
        <div className="m-auto flex w-full max-w-sm flex-col gap-2 py-10">
          <Wordmark />
          {children}
        </div>
      </section>
      <Preview />
    </main>
  );
}
