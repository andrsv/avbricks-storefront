# Requirements Analysis Questions

## Q1. [Operations engineer] Missed weekly refresh

The local cron task can run only while its host and database are available. If a scheduled refresh is missed, what should happen when the service is available again?

- A. Run one catch-up refresh, then resume the weekly schedule.
- B. Wait until the next scheduled weekly window.
- C. Report the missed run and require an operator to trigger it.
- X. Other (please specify)

[Answer]: X, for now we don't need to setup the cron job, we will run in ad-hoc for now and cron job should be planned for the future.

## Q2. [Operations engineer] Reviewing held exceptions

Clean metadata updates should publish automatically, while row-level exceptions wait for review. How should an operator review and resolve those held records in the first version?

- A. Use local CLI commands to list, inspect, and resolve exceptions.
- B. Use a Medusa Admin page.
- C. Review a generated report, correct the source files, and rerun the import.
- X. Other (please specify)

[Answer]: B. Use a Medusa Admin page.
