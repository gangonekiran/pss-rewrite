# SQL change scripts

Database changes for `dbCDD` made by the rewrite, kept under version control so they can go through the DB change process for test and prod.

Naming: `NNN_<table>_<change>.sql`, run in number order. Each script is safe to run more than once and says how to roll it back. Scripts that change a procedure follow the AHS template and add a change-log line.

| Script | Change | Feature |
| ------ | ------ | ------- |
| [001_stblNoOnePlanForm_add_InitialEvalDate.sql](001_stblNoOnePlanForm_add_InitialEvalDate.sql) | Adds `InitialEvalDate datetime2(0) NULL` to `dbo.stblNoOnePlanForm`, with its column description | NOPR Form (87903) |
| [002_Get_NOPR_Forms_rpt_add_InitialEvalDate.sql](002_Get_NOPR_Forms_rpt_add_InitialEvalDate.sql) | `ALTER PROCEDURE Get_NOPR_Forms_rpt`: returns `InitialEvalDate` as the last column (AHS template, change log 1.1). Needs the column script first | NOPR Form (87903) |
