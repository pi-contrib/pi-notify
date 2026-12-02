import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { TmuxClient } from "./tmux/client.ts";
import { type BellSettings, TabStatus } from "./tmux/status.ts";

type PiNotifySettings = {
  notify?: {
    bell?: BellSettings;
  };
};

export default function (pi: ExtensionAPI): void {
  let status: TabStatus | undefined;

  pi.on("session_start", async () => {
    const tmux = TmuxClient.fromEnv();
    if (!tmux) return;
    const settings = pi.getSettings() as PiNotifySettings;
    status = new TabStatus(tmux, settings.notify?.bell);
    await status.startSession();
  });

  pi.on("agent_start", () => status?.start());
  // agent_end may be followed by retries or queued work; wait for final settlement.
  pi.on("agent_settled", () => status?.settled());
  pi.on("ui_prompt_start", () => status?.waitingStarted());
  pi.on("ui_prompt_end", () => status?.waitingEnded());
  pi.on("session_shutdown", async () => {
    const current = status;
    status = undefined;
    await current?.shutdown();
  });
}
