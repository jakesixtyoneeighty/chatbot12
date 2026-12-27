export type ErrorType =
  | "bad_request"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "rate_limit"
  | "offline";

export type Surface =
  | "attachment"
  | "chat"
  | "auth"
  | "api"
  | "stream"
  | "database"
  | "history"
  | "message"
  | "vote"
  | "document"
  | "suggestions"
  | "activate_gateway";

export type ErrorCode = `${ErrorType}:${Surface}`;

export type ErrorVisibility = "response" | "log" | "none";

export const visibilityBySurface: Record<Surface, ErrorVisibility> = {
  activate_gateway: "response",
  api: "response",
  attachment: "response",
  auth: "response",
  chat: "response",
  database: "log",
  document: "response",
  history: "response",
  message: "response",
  stream: "response",
  suggestions: "response",
  vote: "response",
};

export class ChatbotError extends Error {
  type: ErrorType;
  surface: Surface;
  statusCode: number;

  constructor(errorCode: ErrorCode, cause?: string | ErrorOptions) {
    const message = getMessageByErrorCode(errorCode);
    const options = typeof cause === "string" ? undefined : cause;

    super(message, options);

    const [type, surface] = errorCode.split(":");

    this.type = type as ErrorType;
    if (typeof cause === "string") {
      this.cause = cause;
    }
    this.surface = surface as Surface;
    this.statusCode = getStatusCodeByType(this.type);
  }

  toResponse() {
    const code: ErrorCode = `${this.type}:${this.surface}`;
    const visibility = visibilityBySurface[this.surface];

    const { message, cause, statusCode } = this;

    if (visibility === "log") {
      console.error({
        cause,
        code,
        message,
      });

      return Response.json(
        {
          code: "",
          message:
            "Something went sideways — error in the booth. Try again in a bit.",
        },
        { status: statusCode }
      );
    }

    return Response.json({ cause, code, message }, { status: statusCode });
  }
}

export function getMessageByErrorCode(errorCode: ErrorCode): string {
  if (errorCode.includes("database")) {
    return "Database error while checking the vault.";
  }

  switch (errorCode) {
    case "bad_request:attachment":
      return "Couldn’t read this attachment. Check the file and selected model, then attach it again.";
    case "bad_request:api":
      return "That request came in crooked. Check your input and run it back.";

    case "bad_request:activate_gateway":
      return "AI Gateway requires a valid credit card on file to service requests. Please visit https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai%3Fmodal%3Dadd-credit-card to add a card and unlock your free credits.";

    case "unauthorized:auth":
      return "Hold up — sign in before stepping inside.";
    case "forbidden:auth":
      return "Your pass doesn’t cover this room.";

    case "rate_limit:chat":
      return "The hourly chat limit was reached across conversations. Try again later.";
    case "not_found:message":
      return "This message is no longer in the saved chat. Refresh to see the latest conversation.";
    case "not_found:chat":
      return "Couldn’t find that session in the vault. Double-check the link.";
    case "forbidden:chat":
      return "That session’s backstage for someone else.";
    case "unauthorized:chat":
      return "Sign in to tune into this session.";
    case "offline:chat":
      return "Having trouble reaching the booth. Check your connection and try again.";

    case "not_found:document":
      return "That artifact isn’t in the vault. Double-check the link.";
    case "forbidden:document":
      return "That artifact belongs to somebody else’s session.";
    case "unauthorized:document":
      return "Sign in to open that artifact.";
    case "bad_request:document":
      return "That artifact edit didn’t come through clean. Give it another go.";

    default:
      return "Something went sideways — error in the booth. Give it another shot.";
  }
}

function getStatusCodeByType(type: ErrorType) {
  switch (type) {
    case "bad_request":
      return 400;
    case "unauthorized":
      return 401;
    case "forbidden":
      return 403;
    case "not_found":
      return 404;
    case "rate_limit":
      return 429;
    case "offline":
      return 503;
    default:
      return 500;
  }
}
