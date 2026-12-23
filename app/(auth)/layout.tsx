import { Suspense } from "react";
import { Toaster } from "sonner";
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
        <div className="m-auto flex w-full max-w-sm flex-col gap-2 py-10">
          <Wordmark />
          <Suspense fallback={null}>{children}</Suspense>
        </div>
      </section>
      <Preview />
      <Toaster position="top-center" theme="system" />
    </main>
  );
}
