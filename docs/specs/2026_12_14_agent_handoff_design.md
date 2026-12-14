# Pass two: the phone app hands setup to the user's agent

Owner, 2026-12-14: "We ship an app, and a skill and a cli. User downloads the app, the app launches whatever agentic coding app they have on their phone, and sets the shit up for them. However it decides to do that. When it needs macOS, Windows, or Linux it hands off to machine, either revtile CLI or the agent which installs the skills and picks up from there. QR is the communication link or via a hop to charli-site CDN if absolutely necessary. The point is agents do the whole thing." Trilobite is for the people who want to do it by hand; otherwise **wd** (the absolute minimum total moves by the user) is the convention.

Bar: never harder than installing RevenueCat (`feedback_revtile_never_harder_than_revenuecat_wd`).

## The journey

1. **Install RevTile** from the App Store or Play.
2. **"Set up RevTile"** is the Pair screen's first button. It shows the coding agents the app can hand to and opens the chosen one with the setup prompt in it. The user taps Send.
   - **Claude Code:** `https://claude.ai/code/new?q=<prompt>&mode=code`. This opens a cloud coding session prefilled.
   - **GitHub Copilot app:** `https://github.com/copilot/app/launch?open=<ghapp://session/new?mode=autopilot&prompt=…>`.
   - **Codex, Cursor and Replit:** the prompt is copied, then the app opens (no documented prefill). The label says "Open and paste".
3. **The prompt** is `revtile quickstart`'s, plus three phone-specific rules:
   - **wd** stands: choose whatever needs the fewest moves from the user.
   - When a step needs a real computer, hand off: install the skill there, or say the one `revtile quickstart` line to run, and pick up there.
   - **Finish by pairing.** Print the `revtile://pair` link from `revtile phone --link` (a tap in the agent's chat on this phone opens RevTile and pairs it), or show the QR when setup ended on a computer.
4. **The agent does the work:** RevTile on the user's own accounts (Raptor by default), the stores, and their app's side (account tokens, verify, access). It asks only for what only the user can do: store console clicks, keys they must create.
5. **RevTile pairs, and the first sale notification arrives.**

## No secrets in links

Prompts carry no tokens, keys or customer data. URLs leak through history and logs. The pairing link is the only link that carries a device token, and the user's own agent prints it at the end.

## What the app builds (this pass)

- `mobile/src/lib/handoff.ts` (pure, tested):
  - `AGENTS`: id, name, how it opens (`prefill` | `paste`), and the store or app it needs;
  - `setupPrompt()`;
  - `handoffUrl(agent, prompt)`.
- The Pair screen's "Set up RevTile" button and its sheet of agents: it opens the link, or copies the prompt and opens the app.
- `revtile phone --link`: prints the pairing link without a QR, for agents.
- `cli/src/commands/quickstart.ts`: `quickstartPrompt()` gains the phone rules, shared with the app (the app embeds the same text).

## Later

- A charli-site relay (short code → prompt) only if a link turns out too long for an agent. It needs a griefing guard and the owner's yes.
- Detecting which agents are installed (`canOpenURL` needs the schemes declared). For now the app lists them all and opens the web link when an app is absent.
