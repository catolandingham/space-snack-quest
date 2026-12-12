# Checks, in short

Brian designs and playtests. He does not write the code. These are the rules for the automatic checks.

## While a change is still a draft

Put `[skip ci]` in the commit message. GitHub then does not start the checks.

A draft pull request also skips the checks.

Run the tests on your own computer. Paste what they printed in the pull request (for example, "the kitchen tests passed").

## When the pull request is marked ready

The latest commit must not contain `[skip ci]`. If it does, GitHub still does not start the checks. Make one more commit without those words, or open Actions, choose **check**, and press **Run workflow**.

## Before Brian says yes

Run every test once. On GitHub, open Actions, choose **check**, and press **Run workflow**. Leave "Run every test" on.

That is the one full run before the change is merged. If the ready check already ran every test, that run counts.

Each piece of the check stops after 20 minutes. A stuck test cannot run for an hour and a half. A test with no saved time gets its own piece and the full 20 minutes, so a new slow test is not stopped after 3 minutes the first time it runs.
