# SQL change scripts

Database changes for `dbCDD` made by the rewrite, kept under version control so they can go through the DB change process for test and prod.

Naming: `YYYY-MM-DD_NN_<table>_<change>.sql`, run in file-name order. Each script is safe to run more than once and has its rollback at the end as a comment.

| Script | Change | Feature |
| ------ | ------ | ------- |
| [2026-11-25_01_stblNoOnePlanForm_add_InitialEvalDate.sql](2026-11-25_01_stblNoOnePlanForm_add_InitialEvalDate.sql) | Adds `InitialEvalDate datetime2(0) NULL` to `dbo.stblNoOnePlanForm`, with its column description | NOPR Form (87903) |
