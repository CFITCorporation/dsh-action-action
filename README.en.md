# dsh-action-action

[中文](README.md) | **English**

Pick an action next to the chat input and send your message with it. The model receives an `<action>` context block (who did what to whom, and what was said), and can answer with an action of its own through tools. Every action plays a short animated overlay on screen.

## Screenshots

| | |
|:---:|:---:|
| ![Pat](screenshots/01-pat.jpg) | ![Feed](screenshots/02-feed.jpg) |
| ![Hug](screenshots/03-hug.jpg) | ![Flick](screenshots/04-flick.jpg) |

## Install

```
dsh plugin --profile web add github:CFITCorporation/dsh-action-action
```

You can also pass a local directory instead of `github:CFITCorporation/dsh-action-action`. Then enable the plugin in the plugin list.

## How to use

1. Click the hand button in the composer tool row; an action picker floats above the input box.
2. Pick an action (optionally add a short line to say with it), then close the picker.
3. Send your message as usual. The host inserts the action context right after your message, so the model sees it in the same turn.
4. An action is consumed once: after the message is sent, the dot on the button is gone.

What the model sees:

```
<action from="她" to="你" name="摸摸头">
【人称】她
【动作】摸摸头
【描写】她轻轻摸了摸你的头。
【话语】「乖。」
</action>
```

A reminder line after the block tells the model it may call `perform_action` to return an action. When it does, the `你 / 她` in the block swap and it lands after the tool result.

Calling a tool is optional: a plain text reply works just as well.

## Model tools

- `list_actions` — list the configured actions (id, name, description, default speech).
- `perform_action` — perform an action on the user. `action` is an id or a name (unknown names become custom actions); `speech` and `note` are optional.

## Settings

Under `Settings → 动作互动` you can change:

- **Action presets**: add, edit, delete, restore defaults; 15 built-in actions.
- **Pronouns**: the two names `她` and `你` (defaults 她 / 你), used in the action block and for `{ta}` inside descriptions; with a restore-defaults button.
- **Animation palette**: bluepink (default), goldpink, purplegold, tealgold.

Settings are stored in `DSH_HOME/dsh-action-action/settings.json`.

## Animations

Each of the 15 built-in actions has its own short animation (hand illustrations + vector effects) played on a transparent overlay; it never blocks the mouse or input, and falls back to a still frame when reduced motion is enabled. Design and timelines: [docs/02-动画设计.md](docs/02-动画设计.md) (Chinese).

## Test

```
node --test
```

## License

MIT, see [LICENSE](LICENSE).
