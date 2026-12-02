# UI navigation audit — 2026-12-02

Task-first order: navigation, current operational screen, command overview, career status. Workbench primary action before historical receipt and secondary career shortcut. Existing dock, full tabs, save/account, game formulas and cloud storage are retained. The area selector includes all 13 native pages; back/forward remembers up to 50 visits and their vertical scroll offset, is reset when leaving play, and does not alter browser history or save data. Selecting a different page after going back discards the forward path.

The mobile acceptance workflow captures actual browser viewport screenshots at top/middle/bottom of all 13 areas on four touch-emulated profiles. Automated navigation checks cover area selection, forward/back, branching history, horizontal overflow, touch and existing order/save/character actions. Artifacts remain private. Screenshots require separate visual review before declaring UI acceptance; emulation is not a physical-device test.

Release gate: publish-game now requires the full touch and scroll audit before staging or public push. Six profiles including desktop and tablet, up to 234 screenshots. No live approval is inferred from a source commit; verify the exact release and workflow results separately.

Character visibility correction: one always-accessible compact identity is integrated into the sticky journey navigator. Portrait (or explicit Choose character placeholder), class, level and free attribute points; click opens native career. No duplicate character HUD or change to simulation, points, classes, saves or schema. Mobile and encrypted release tests assert shortcut and portrait after selection, plus scroll visibility and direct career access.
