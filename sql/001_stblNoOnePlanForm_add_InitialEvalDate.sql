/*
  NOPR Form — add Date of Initial Evaluation to stblNoOnePlanForm (dbCDD)

  Requested change: the NOPR form needs a "Date of Initial Evaluation" field. Until now the
  date has been typed into the client's Notes because the form had no place for it.
  Decision (team lead): add a nullable column. The form and API require the
  date when RefStatus is 4 or 5 (requested by the Data and Reporting Coordinator); the column stays nullable because
  the other reasons and existing rows have no value.

  Safe to run more than once. Existing rows get NULL; no data is changed.
  Adding a nullable column is a metadata-only change, so it is safe on a table with data.
  Needs ALTER permission on the table (and on the database DDL trigger, if one is in place).
*/
USE [dbCDD]
GO

IF COL_LENGTH('dbo.stblNoOnePlanForm', 'InitialEvalDate') IS NULL
BEGIN
    ALTER TABLE [dbo].[stblNoOnePlanForm] ADD [InitialEvalDate] [datetime2](0) NULL;
END
GO

IF NOT EXISTS (
    SELECT 1 FROM sys.extended_properties
    WHERE major_id = OBJECT_ID('dbo.stblNoOnePlanForm')
      AND minor_id = COLUMNPROPERTY(OBJECT_ID('dbo.stblNoOnePlanForm'), 'InitialEvalDate', 'ColumnId')
      AND name = N'MS_Description'
)
BEGIN
    EXEC sys.sp_addextendedproperty
        @name = N'MS_Description',
        @value = N'Date of Initial Evaluation. Required by the NOPR form when RefStatus is 4 or 5. Not before Date of Birth; not after StatusDate.',
        @level0type = N'SCHEMA', @level0name = N'dbo',
        @level1type = N'TABLE',  @level1name = N'stblNoOnePlanForm',
        @level2type = N'COLUMN', @level2name = N'InitialEvalDate';
END
GO

/*
  Rollback (drops the column and any dates saved in it):

  EXEC sys.sp_dropextendedproperty
      @name = N'MS_Description',
      @level0type = N'SCHEMA', @level0name = N'dbo',
      @level1type = N'TABLE',  @level1name = N'stblNoOnePlanForm',
      @level2type = N'COLUMN', @level2name = N'InitialEvalDate';
  GO
  ALTER TABLE [dbo].[stblNoOnePlanForm] DROP COLUMN [InitialEvalDate];
  GO
*/
