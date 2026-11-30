/***************************************************************************************************
										Agency of Human Services
								Stand-Alone Script (Template version: 1.4)
****************************************************************************************************
NAME:			AlterGet_NOPR_Forms_rpt
SOURCE FILE:	002_Get_NOPR_Forms_rpt_add_InitialEvalDate.sql
PURPOSE:		Adds InitialEvalDate (Date of Initial Evaluation) to the NOPR Forms report.
				Requested by the Data and Reporting Coordinator (User Story 87903).
				Run after 001_stblNoOnePlanForm_add_InitialEvalDate.sql.
				The new column is returned LAST so the existing columns keep their positions.
DATA TABLES:	stblPeople, stblReportingRegion, stblNoOnePlanForm, stblReportingRegion
ERROR NUMBERS:	21 - 50000 = Run-time error (SQL Server generated)
				50009 = Data/Schema integrity error (developer generated)
TEST SCRIPT:	CreateGet_NOPR_Forms_rpt_TEST.sql
ROLLBACK:		Re-run the previous version of the procedure (without InitialEvalDate).
============================================ CHANGE LOG ============================================
NAME			DATE		CONTROL#			ACTION
====================================================================================================
Anna Goren		10/1/2019	1.0 (CDD_Internal)	Created script from template v1.4.
L. Jagirala				1.1 (US 87903)		Added InitialEvalDate to the result.
***************************************************************************************************/
USE [dbCDD]
GO

IF COL_LENGTH('dbo.stblNoOnePlanForm', 'InitialEvalDate') IS NULL
	RAISERROR('stblNoOnePlanForm.InitialEvalDate is missing. Run 001_stblNoOnePlanForm_add_InitialEvalDate.sql first.', 16, 1);
GO

ALTER PROCEDURE [dbo].[Get_NOPR_Forms_rpt]
	@txtFormStart AS DATE,
	@txtFormEnd AS DATE,
	@DebugMode AS BIT = 0
AS
/***************************************************************************************************
										Agency of Human Services
								Stored Procedure (Template version: 1.8)
****************************************************************************************************
NAME:				Get_NOPR_Forms_rpt
SOURCE FILE:		Get_NOPR_Forms_rpt.sql
REQUIRED PARAMETERS:@txtFormStart is the start date for form date range
					@txtFormEnd is the end date for form date range
PURPOSE:			Returns data for NOPR_Forms report
DATA TABLES:		stblPeople, stblReportingRegion, stblNoOnePlanForm, stblReportingRegion
RETURN VALUES:		0 = Success
					1 = Processing error occurred
ERROR NUMBERS:		21 - 50000 = Run-time error (SQL Server generated)
					50001 = Required parameter not supplied error (developer generated)
					50002 = Parameter invalid error (developer generated)
					50003 = Data/Schema integrity error (developer generated)
TEST SCRIPT:		Get_NOPR_Forms_rpt_TEST.sql
============================================ CHANGE LOG ============================================
NAME			DATE		CONTROL#			ACTION
====================================================================================================
Anna Goren		10/01/2019	1.0 (CDD_Internal)	Created stored procedure from template v1.8.
L. Jagirala				1.1 (US 87903)		Added nop.InitialEvalDate (last column).
***************************************************************************************************/
/*#################################### INITIALIZATION SECTION ####################################*/
-- NOTE: ALL constants and variables must be declared in this section.
BEGIN TRY
	SET XACT_ABORT ON;	-- Catch all run-time errors and halt transaction.
	SET NOCOUNT ON;		-- Don't count records.

	-- Declare constants here. Use the "@CONST_" prefix.
	DECLARE @CONST_DatabaseName				VARCHAR(50),
			@CONST_ProcedureName			VARCHAR(100);

	-- Set constants here. Use AHS-soft coding techniques for constants that need to be soft coded.
	SELECT	@CONST_DatabaseName		= DB_NAME(),
			@CONST_ProcedureName	= OBJECT_NAME(@@PROCID);

	-- Declare local variables here.
	DECLARE @ErrorMessage				VARCHAR(1000),
			@InvalidValue	 			VARCHAR(1000),
			@BenchTime					DATETIME;

	-- Set local variables here.
	SELECT	@BenchTime					= GETDATE();

/*####################### REQUIRED INPUT PARAMETER ERROR CHECKING SECTION ########################*/
	-- NOTE: 50001 and 50002 errors should be thrown in this section.

	-- Use the following for 50001 non-text-based parameters.
	IF (@txtFormStart IS NULL)
		RAISERROR(50001, 16, 1, @CONST_ProcedureName, '@txtFormStart') WITH SETERROR, LOG;

	IF (@txtFormEnd IS NULL)
		RAISERROR(50001, 16, 1, @CONST_ProcedureName, '@txtFormEnd') WITH SETERROR, LOG;

/*######################################### MAIN SECTION #########################################*/
	-- NOTE: All INSERT, UPDATE and DELETE statements must be within a transaction.

		-- Use this methodology to embed IF @DebugMode = 1 PRINT statements as needed to check variable values, row counts, enable benchmark timing, etc.
		IF @DebugMode = 1 PRINT 'Start time is 0.000000';

--cqryNOPRForms
SELECT DISTINCT rr.RName
	,nop.ChildID
	,[LastName] + ', ' + [FirstName] AS CName
	,p.SS
	,p.DOB
	--,IIf([Gender]="F","Female","Male") AS GenderName
	,CASE WHEN p.Gender = 'F'
			THEN 'Female'
		WHEN p.Gender = 'M'
			THEN 'Male'
		ELSE p.Gender
	END AS GenderName
	,rr1.RName AS OriginalRegion
	,nop.MonthReporting
	,nop.RefStatus
	,nop.Screening
	,nop.ReferredBack
	,nop.StatusDate
	,nop.InitialEvalDate	-- 1.1: Date of Initial Evaluation
FROM stblPeople AS p
LEFT JOIN stblReportingRegion AS rr ON p.Region = rr.ID
LEFT JOIN stblNoOnePlanForm AS nop ON p.ChildID = nop.ChildID
LEFT JOIN stblReportingRegion AS rr1 ON nop.Region = rr1.ID --ON p.ChildID = nop.ChildID
WHERE nop.FormDate >= @txtFormStart
	AND nop.FormDate <= @txtFormEnd
ORDER BY rr.RName, [LastName] + ', ' + [FirstName]


		IF @DebugMode = 1 PRINT 'End time is ' + CONVERT(VARCHAR(20), DATEDIFF(ms, @BenchTime, GETDATE())/1000.0);


	RETURN(0);
END TRY
/*################################# FINAL ERROR CHECKING SECTION #################################*/
BEGIN CATCH
	-- NOTE: Avoid using cursors. Cursor clean-up: IF CURSOR_STATUS('global','<CURSOR>')>-1 BEGIN CLOSE <CURSOR> DEALLOCATE <CURSOR> END;
	-- Rollback the transaction if it actually began.
	--IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION; -- Should be removed if the BEGIN TRANSACTION statement was removed.
	-- Alert the user of the bad news.
	EXEC dbGlobalAdmin.dbo.RaiseError @CONST_DatabaseName; -- NOTE: If dbGlobalAdmin is not deployed on the server, remove this line.
	PRINT ERROR_MESSAGE();
	RETURN(1);
END CATCH
GO
