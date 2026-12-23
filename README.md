# user-mark

A Claude Code mod that makes your own messages easy to spot when you scroll back through a conversation, without breaking a translucent terminal.

Claude Code draws your prompts on a full-width opaque background band. Over a terminal with `background-opacity` (Ghostty, kitty, iTerm2) that band shows as a solid block. This mod draws your messages instead with a thin bar down their left edge and **no background at all**:

```
▎ How do I tune the K_z gain of the compensator?
▎ And does it change the phase margin?

⏺ To tune K_z, place the poles of A_K…
```

- The bar takes its colour from your own configs, read at session start: the active **Starship** palette (`palette = "…"`, entry `git-fg` by default, the palette's soft tone), else the **Ghostty** theme's palette (the theme Ghostty actually ends on, `config-file` includes and `light:…,dark:…` pairs followed), else a **Claude Code theme key** (`suggestion`), which follows its light/dark theme.
- The text keeps the terminal's own foreground, so it matches your terminal theme. Prompts wrap to the window width with the bar on every line.
- Only prompts you typed (or sent from the Remote Control bridge) are restyled. Task notifications, messages from other agents, and the desktop, VS Code and mobile surfaces keep Claude Code's own drawing.

## Limits

Two rows showing your prompt are drawn by Claude Code alone and are not open to mods (no `ui.render` component is raised for them), so they keep the engine's opaque `userMessageBackground` band and get no bar:

- the row of a **slash command** you sent (`/dispatch …`, `/plan …`); only its queued placeholder gets the bar;
- the **sticky header** that repeats your last prompt at the top of the screen when you scroll up in fullscreen mode.

Their background comes from your Claude Code theme's `userMessageBackground`; a custom theme cannot make it transparent (`transparent`, `default` and `ansi:default` fall back to the base theme's grey).

## Options

| Option | Default | |
| --- | --- | --- |
| `source` | `starship` | `starship`, `ghostty`, `theme`, or a `#rrggbb` colour |
| `starshipKey` | `git-fg` | entry of the active `[palettes.*]` table (`dir` = the strong prompt colour) |
| `ghosttyIndex` | `4` | Ghostty palette slot used when Starship gives no colour |
| `fallback` | `suggestion` | Claude Code theme key used when no config gives a colour |
| `bar` | `▎` | `▏` thinnest, `▎` thin, `▍` medium, `│` line |
| `dim` | `false` | draw the bar dimmed |

## Install

At the prompt of a terminal session:

```
/plugin install user-mark --marketplace Lucasbk38/claude-user-mark
```

From a shell: `claude plugin install user-mark --marketplace Lucasbk38/claude-user-mark`.
