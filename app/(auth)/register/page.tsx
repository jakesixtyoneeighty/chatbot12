"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useActionState, useEffect, useState } from "react";
import { AuthForm } from "@/components/chat/auth-form";
import { SubmitButton } from "@/components/chat/submit-button";
import { toast } from "@/components/chat/toast";
import { type RegisterActionState, register } from "../actions";

export default function Page() {
  const router = useRouter();
  const chatId = useSearchParams().get("chatId");
  const [email, setEmail] = useState("");
  const [isSuccessful, setIsSuccessful] = useState(false);

  const [state, formAction] = useActionState<RegisterActionState, FormData>(
    register,
    { status: "idle" }
  );

  const { update: updateSession } = useSession();

  // biome-ignore lint/correctness/useExhaustiveDependencies: router and updateSession are stable refs
  useEffect(() => {
    if (state.status === "user_exists") {
      toast({
        description:
          "You’re already on the list — try stepping inside instead.",
        type: "error",
      });
    } else if (state.status === "failed") {
      toast({
        description: "Couldn’t mint your pass right now. Give it another shot.",
        type: "error",
      });
    } else if (state.status === "invalid_data") {
      toast({
        description:
          "Something looks off in those fields. Double-check and retry.",
        type: "error",
      });
    } else if (state.status === "success") {
      toast({
        description: "You’re on the list — welcome to Mojo’s Vibe House!",
        type: "success",
      });
      setIsSuccessful(true);
      updateSession();
      router.refresh();
    }
  }, [state.status]);

  const handleSubmit = (formData: FormData) => {
    setEmail(formData.get("email") as string);
    formAction(formData);
  };

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Get on the list</h1>
      <p className="text-sm text-muted-foreground">
        Create a free account to chat with Mojo.
      </p>
      <AuthForm action={handleSubmit} defaultEmail={email}>
        <SubmitButton isSuccessful={isSuccessful}>Claim pass</SubmitButton>
        <p className="text-center text-[13px] text-muted-foreground">
          {"Already a regular? "}
          <Link
            className="text-foreground underline-offset-4 hover:underline"
            href={{ pathname: "/login", query: chatId ? { chatId } : {} }}
          >
            Step inside
          </Link>
        </p>
      </AuthForm>
    </>
  );
}
