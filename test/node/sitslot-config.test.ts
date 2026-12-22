/** wrangler.jsonc puts Sitslot in landing-page mode wherever it is deployed. */
import { resolve } from "node:path";

import { expect, it } from "vitest";
import { unstable_readConfig } from "wrangler";

const config = resolve(import.meta.dirname, "../../wrangler.jsonc");

it.each(["preview", "production"])("%s is a landing page: waitlist on, no accounts, nothing to buy", (env) => {
  expect(unstable_readConfig({ config, env }).vars).toMatchObject({
    WAITLIST_ENABLED: "true",
    ACCESS_MODE: "closed",
    CHECKOUT_ENABLED: "false",
    EARLY_ACCESS_BANNER: "false",
    PRICE_CLICK_PLANS: "",
  });
});

it("doesn't carry the template's Turnstile widget, which belongs to another host", () => {
  expect(unstable_readConfig({ config, env: "preview" }).vars.TURNSTILE_SITE_KEY).not.toBe("0x4AAAAAAG4aL14_8qdaz5fJ");
});
