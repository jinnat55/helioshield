# Building HELIOSHIELD for Kiroween 2026: a decision lab where the storm is real and the consequences are scenarios

*Written as part of the Kiroween 2026 hackathon.*

In May 2024 a solar storm reached G5, and farm equipment that relied on GPS wandered off its rows. Most space-weather tools stop at the hazard. HELIOSHIELD asks the next question: if you could protect only some things, what would each choice cost you?

**Three layers.** Observed NASA DONKI records, NOAA scale levels derived from them, and our own transparent dependency-graph model. The model is labelled illustrative and mitigations never change the hazard.

**Every protection has a price.** Satellite safe-mode cuts exposure but costs availability. The Decision Split shows baseline and protected side by side with a reproducible scenario ID.

**What Kiro did.** [CONFIRM and edit to match what you really did: specs, steering that forbids invented numbers, a hook that runs tests on save, an MCP server over the DONKI data, property-based tests.] One moment I want to keep: Kiro suggested higher vulnerability numbers with no evidence behind them. I declined, because the project's rule is that no number changes without a source.

**What it cannot tell you.** It replays one past storm, it is not a forecast, and the peak radiation level is only confirmed as S1 or higher from NOAA.

Try it: https://jinnat55.github.io/helioshield/ · Code: https://github.com/jinnat55/helioshield
