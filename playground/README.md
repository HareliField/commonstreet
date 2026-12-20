# Commonstreet Playground

Run `python3 playground/preview.py` from the repository root, then open [the local game chooser](http://127.0.0.1:8743/) in the Codex in-app browser. Leave sound off. **Games** returns from either platform. The account menu, bug report and question links are visible throughout the platforms and hidden during play.

- [Commonstreet](http://127.0.0.1:8743/playground/) opens the original city experience. The Python preview records early-access addresses in `~/.local/share/commonstreet/early-access/signups.sqlite`. Static hosting stores the address in the browser only. The form checks address format only. The browser remembers the display email, theme and city version notes. Changing email keeps the same browser library. City agent edits and review submissions remain simulated. Play opens the current city.
- [Hill Battle](http://127.0.0.1:8743/hilltop/platform/) uses real local source copies, builds and published snapshots. See the [platform manual](../commonstreet/hilltop/README.md#local-game-platform) and [agent rules](../commonstreet/hilltop/AGENTS.md).

The original city welcome image is a High quality export at Maré Coffee in the rain. The game camera was at (259, 1.12, 372), aimed at (269, 2.1, 361) with a 44 degree field of view.
