/**
 * Email-to-agent dialog. Opening and cancel never post.
 * Send to agent is the consent: it is enabled as soon as the dialog is open.
 */

export type EmailDialogPhase = "ready" | "sending" | "sent" | "error";

export type EmailDialogState = {
  open: boolean;
  phase: EmailDialogPhase;
  message: string;
};

export type EmailDialogAction =
  | { type: "open" }
  | { type: "cancel" }
  | { type: "confirm" }
  | { type: "success"; message: string }
  | { type: "error"; message: string };

export function initialEmailDialog(): EmailDialogState {
  return { open: false, phase: "ready", message: "" };
}

export function canConfirmWorksheetEmail(state: EmailDialogState): boolean {
  return state.open && state.phase !== "sending" && state.phase !== "sent";
}

export function reduceEmailDialog(
  state: EmailDialogState,
  action: EmailDialogAction,
): { state: EmailDialogState; post: boolean } {
  switch (action.type) {
    case "open":
      return {
        state: { open: true, phase: "ready", message: "" },
        post: false,
      };
    case "cancel":
      if (state.phase === "sending") return { state, post: false };
      return { state: { ...initialEmailDialog(), open: false }, post: false };
    case "confirm":
      if (!canConfirmWorksheetEmail(state)) return { state, post: false };
      return { state: { ...state, phase: "sending", message: "" }, post: true };
    case "success":
      return { state: { ...state, phase: "sent", message: action.message }, post: false };
    case "error":
      return { state: { ...state, phase: "error", message: action.message }, post: false };
    default:
      return { state, post: false };
  }
}
