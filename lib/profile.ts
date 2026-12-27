import { z } from "zod";

export const profileLimits = {
  bio: 3500,
  goals: 200,
  interests: 160,
  location: 100,
  name: 80,
  occupation: 120,
  replyStyle: 200,
};

const field = (limit: number) =>
  z
    .string()
    .max(limit)
    .trim()
    .refine((value) => !value.includes("\0"))
    .optional();

export const profileSchema = z
  .strictObject({
    bio: field(profileLimits.bio),
    goals: field(profileLimits.goals),
    interests: field(profileLimits.interests),
    location: field(profileLimits.location),
    name: field(profileLimits.name),
    occupation: field(profileLimits.occupation),
    replyStyle: field(profileLimits.replyStyle),
  })
  .transform(
    (values) =>
      Object.fromEntries(
        Object.entries(values).filter(([, value]) => value)
      ) as typeof values
  );

export type UserProfile = z.infer<typeof profileSchema>;
