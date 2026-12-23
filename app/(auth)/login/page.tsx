"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { useActionState, useEffect, useState } from "react";

import { AuthForm } from "@/components/chat/auth-form";
import { SubmitButton } from "@/components/chat/submit-button";
import { toast } from "@/components/chat/toast";
import { type LoginActionState, login } from "../actions";

export default function Page() {
  const router = useRouter();
  const chatId = useSearchParams().get("chatId");
  const [email, setEmail] = useState("");
  const [isSuccessful, setIsSuccessful] = useState(false);

  const [state, formAction] = useActionState<LoginActionState, FormData>(
    login,
    { status: "idle" }
  );

  const { update: updateSession } = useSession();

  // biome-ignore lint/correctness/useExhaustiveDependencies: router and updateSession are stable refs
  useEffect(() => {
    if (state.status === "failed") {
      toast({
        description: "No dice — check that email and password.",
        type: "error",
      });
    } else if (state.status === "invalid_data") {
      toast({
        description:
          "Something looks off in those fields. Double-check and retry.",
        type: "error",
      });
    } else if (state.status === "success") {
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
      <h1 className="text-2xl font-semibold tracking-tight">
        Back in the house
      </h1>
      <p className="text-sm text-muted-foreground">
        Sign in to chat with Mojo and open your saved sessions.
      </p>
      <AuthForm action={handleSubmit} defaultEmail={email}>
        <SubmitButton isSuccessful={isSuccessful}>Step inside</SubmitButton>
        <p className="text-center text-[13px] text-muted-foreground">
          {"First time here? "}
          <Link
            className="text-foreground underline-offset-4 hover:underline"
            href={{ pathname: "/register", query: chatId ? { chatId } : {} }}
          >
            Get on the list
          </Link>
        </p>
      </AuthForm>
    </>
  );
}
