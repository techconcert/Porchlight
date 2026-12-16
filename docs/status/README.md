# Status logs

Per-task agent progress logs were removed from the working tree in Release 14 (M0 to M5, batches, art rollout S0 to S7, v2, v3, R4, R9 phases, R10 to R13 world logs and the older QA round 2 notes). They are history, not documentation. Recover any of them with git, for example `git show a89eabf:docs/status/m1.md` (a89eabf is the last commit that contains them; `git ls-tree -r a89eabf --name-only docs/status` lists them, and `docs/qa/round2` and other removed QA files are in the same commit).

For current behaviour read README.md and docs/design-guidelines.md, and for open work docs/BACKLOG.md. New task logs may be added here while a release is in progress and cleaned up before the merge.
