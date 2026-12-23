import { definePlugin } from "vite-plus/lint/plugins";

import { noConditionalExpect } from "./rules/no-conditional-expect.ts";
import { noFixedSleep } from "./rules/no-fixed-sleep.ts";
import { noFlakeMasking } from "./rules/no-flake-masking.ts";
import { noSilentCatch } from "./rules/no-silent-catch.ts";
import { noTestDoubles } from "./rules/no-test-doubles.ts";
import { noUnsignaledPoll } from "./rules/no-unsignaled-poll.ts";

export default definePlugin({
  meta: { name: "landmines" },
  rules: {
    "no-conditional-expect": noConditionalExpect,
    "no-fixed-sleep": noFixedSleep,
    "no-flake-masking": noFlakeMasking,
    "no-flake-masking-timeout": noFlakeMasking,
    "no-silent-catch": noSilentCatch,
    "no-test-doubles": noTestDoubles,
    "no-unsignaled-poll": noUnsignaledPoll,
  },
});
