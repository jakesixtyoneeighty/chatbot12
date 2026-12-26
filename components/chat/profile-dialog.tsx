"use client";

import {
  type ChangeEvent,
  type FormEvent,
  useCallback,
  useEffect,
  useState,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { profileLimits, profileSchema, type UserProfile } from "@/lib/profile";
import { Signal } from "./mojo";

const profileUrl = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/profile`;

const questions = [
  ["name", "What should Mojo call you?", "Name or nickname"],
  ["location", "Where are you based?", "City or region"],
  ["occupation", "What do you do?", "Job, studies, or other work"],
  ["interests", "What are you into?", "Music, cooking, climbing…"],
  ["goals", "What are you working toward?", "Recording my first album"],
  ["replyStyle", "How do you like your replies?", "Short, with examples"],
] as const;

async function loadProfile(signal: AbortSignal) {
  const response = await fetch(profileUrl, { cache: "no-store", signal });
  if (!response.ok) {
    throw new Error("Profile unavailable");
  }
  return profileSchema.parse(await response.json());
}

export function ProfileDialog({ onClose }: { onClose: () => void }) {
  const [draft, setDraft] = useState<UserProfile | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    loadProfile(controller.signal)
      .then(setDraft)
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoadFailed(true);
        }
      });
    return () => controller.abort();
  }, []);

  const changeField = useCallback(
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const { name, value } = event.currentTarget;
      setDraft((current) => ({ ...current, [name]: value }));
    },
    []
  );

  const clearFields = useCallback(() => setDraft({}), []);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!(open || saving)) {
        onClose();
      }
    },
    [saving, onClose]
  );

  const save = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!draft || saving) {
        return;
      }
      setSaving(true);
      setSaveFailed(false);
      try {
        const response = await fetch(profileUrl, {
          body: JSON.stringify(draft),
          headers: { "Content-Type": "application/json" },
          method: "PUT",
        });
        if (!response.ok) {
          throw new Error("Save failed");
        }
        toast.success("Profile saved. Changes apply from your next message.");
        onClose();
      } catch {
        setSaveFailed(true);
        setSaving(false);
      }
    },
    [draft, saving, onClose]
  );

  return (
    <Dialog onOpenChange={handleOpenChange} open>
      <DialogContent
        className="profile-dialog max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden rounded-3xl p-0 sm:max-w-xl"
        showCloseButton={!saving}
      >
        <DialogHeader className="px-5 pt-5 pb-4 sm:px-7 sm:pt-7">
          <DialogTitle className="flex items-center gap-3 font-semibold text-2xl tracking-tight">
            <Signal />
            Your profile
          </DialogTitle>
          <DialogDescription>
            Every field is optional. To personalize replies, Mojo shares your
            saved answers with your selected AI model on each message.
          </DialogDescription>
        </DialogHeader>
        {loadFailed === true && (
          <p className="px-5 pb-5 text-destructive sm:px-7" role="alert">
            Couldn’t load your profile. Close and reopen it to try again.
          </p>
        )}
        {!(draft || loadFailed) && (
          <p className="px-5 pb-5 sm:px-7" role="status">
            Loading profile…
          </p>
        )}
        {draft !== null && (
          <form className="flex min-h-0 flex-col" onSubmit={save}>
            <fieldset
              className="grid min-h-0 min-w-0 grid-cols-1 gap-4 overflow-y-auto overscroll-contain px-5 pt-1 pb-5 sm:grid-cols-2 sm:px-7"
              disabled={saving}
            >
              {questions.map(([key, label, placeholder]) => (
                <label
                  className={
                    key === "goals" || key === "replyStyle"
                      ? "col-span-full"
                      : "min-w-0"
                  }
                  htmlFor={`profile-${key}`}
                  key={key}
                >
                  {label}
                  <Input
                    autoComplete="off"
                    className="mt-1.5 h-10 rounded-xl"
                    id={`profile-${key}`}
                    maxLength={profileLimits[key]}
                    name={key}
                    onChange={changeField}
                    placeholder={placeholder}
                    value={draft[key] ?? ""}
                  />
                </label>
              ))}
              <label className="col-span-full" htmlFor="profile-bio">
                <span className="flex items-center justify-between">
                  Short bio
                  <span
                    aria-hidden="true"
                    className="font-normal text-muted-foreground text-xs tabular-nums"
                  >
                    {draft.bio?.length ?? 0} / {profileLimits.bio}
                  </span>
                </span>
                <Textarea
                  className="mt-1.5 h-24"
                  id="profile-bio"
                  maxLength={profileLimits.bio}
                  name="bio"
                  onChange={changeField}
                  placeholder="Anything else you’d like Mojo to know about you?"
                  value={draft.bio ?? ""}
                />
              </label>
            </fieldset>
            {saveFailed === true && (
              <p className="px-5 pb-3 text-destructive sm:px-7" role="alert">
                Couldn’t save your profile. Your edits are still here. Try
                again.
              </p>
            )}
            <div className="flex items-center justify-end gap-1 border-t px-3 py-3 sm:gap-2 sm:px-6 sm:py-4">
              <Button
                className="mr-auto text-muted-foreground"
                disabled={saving || !Object.values(draft).some(Boolean)}
                onClick={clearFields}
                size="sm"
                type="button"
                variant="ghost"
              >
                Clear fields
              </Button>
              <Button
                disabled={saving}
                onClick={onClose}
                size="sm"
                type="button"
                variant="ghost"
              >
                Cancel
              </Button>
              <Button
                className="profile-save rounded-full"
                disabled={saving}
                type="submit"
              >
                {saving ? "Saving…" : "Save profile"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
