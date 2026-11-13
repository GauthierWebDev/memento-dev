import { Show } from "solid-js";
import type { AnalyticsConfig } from "./analytics-config";

/** Audience measurement script, deferred so that it never delays the page. */
export function AnalyticsScript(props: { readonly config: AnalyticsConfig | undefined }) {
  return (
    <Show when={props.config}>
      {(config) => <script defer src={config().scriptUrl} data-website-id={config().websiteId} />}
    </Show>
  );
}
