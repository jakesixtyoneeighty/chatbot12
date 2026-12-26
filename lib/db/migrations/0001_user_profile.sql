CREATE TABLE "UserProfile" (
	"profile" json NOT NULL,
	"userId" uuid PRIMARY KEY NOT NULL
);
--> statement-breakpoint
ALTER TABLE "UserProfile" ADD CONSTRAINT "UserProfile_userId_User_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE cascade ON UPDATE no action;