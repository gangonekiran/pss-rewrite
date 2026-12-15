import { Router } from "express";
import * as controller from "./referral-form.controller.js";

const router = Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     ReferralFormInput:
 *       type: object
 *       description: >
 *         Writable stblReferralForm columns. Every field is optional on update.
 *         Dates use YYYY-MM-DD. FormType is always saved as 'Referral', and
 *         FormDate always follows ReReferralDate, or ReferralDate when there is
 *         none (the loop views read it as the referral date). An "Other" text
 *         field is required when its Other option is chosen and is cleared
 *         when it isn't.
 *       properties:
 *         Region: { type: integer, example: 3, description: "Required. Must be a reporting region" }
 *         ReferralDate: { type: string, format: date, description: "Date of Referral. Required; not before DOB" }
 *         ReReferralDate: { type: string, format: date, nullable: true, description: "Not before ReferralDate" }
 *         MonthReporting: { type: integer, nullable: true }
 *         SU_id: { type: integer, nullable: true }
 *         SUName: { type: string, maxLength: 50, nullable: true }
 *         CountyCode: { type: string, maxLength: 12, nullable: true }
 *         Town: { type: string, maxLength: 3, nullable: true }
 *         FamilyIsSvcCord: { type: boolean }
 *         SvcCordFirstName: { type: string, maxLength: 50, nullable: true }
 *         SvcCordLastName: { type: string, maxLength: 50, nullable: true }
 *         SvcCordType: { type: integer, enum: [1, 2, 3], nullable: true, description: "1 EI, 2 School, 3 Other (slstSvcCordType)" }
 *         SvcCordOtherDesc: { type: string, maxLength: 255, nullable: true, description: "Required when SvcCordType is 3" }
 *         Ethnicity: { type: integer, nullable: true, description: "ID from slstEthnicity" }
 *         PrimaryLanguage: { type: integer, enum: [1, 2], nullable: true, description: "1 English, 2 Other" }
 *         PrimaryLanguageOther: { type: string, maxLength: 255, nullable: true, description: "Required when PrimaryLanguage is 2" }
 *         SecondaryLanguage: { type: integer, enum: [1, 2], nullable: true, description: "1 English, 2 Other" }
 *         SecondaryLanguageOther: { type: string, maxLength: 255, nullable: true, description: "Required when SecondaryLanguage is 2" }
 *         Custody: { type: integer, nullable: true }
 *         CAPTAReferral: { type: integer, enum: [-1, 0], nullable: true, description: "-1 Yes, 0 No" }
 *         EducationalSurrogate: { type: integer, nullable: true }
 *         Medicaid: { type: boolean }
 *         Private: { type: boolean }
 *         NoInsurance: { type: boolean }
 *         CSHN: { type: integer, nullable: true }
 *         RefSrcCISIntake: { type: boolean }
 *         RefSrcPrimaryProv: { type: boolean }
 *         RefSrcChildCare: { type: boolean }
 *         RefSrcFamily: { type: boolean }
 *         RefSrcSchool: { type: boolean }
 *         RefSrcDCF: { type: boolean }
 *         RefSrcOther: { type: boolean, description: "At least one RefSrc* source is required" }
 *         RefSrcOtherDesc: { type: string, maxLength: 255, nullable: true, description: "Required when RefSrcOther is true" }
 *         NonEarlyIntervention: { type: boolean, description: "Non Medicaid, Non EI" }
 *         RefConAll: { type: boolean }
 *         RefConAdaptive: { type: boolean }
 *         RefConCognitive: { type: boolean }
 *         RefConCommunication: { type: boolean }
 *         RefConMotor: { type: boolean }
 *         RefConSocial: { type: boolean }
 *         RefConScreening: { type: boolean }
 *         RefConOther: { type: boolean }
 *         RefConOtherDesc: { type: string, maxLength: 255, nullable: true, description: "Required when RefConOther is true" }
 *     ReferralForm:
 *       allOf:
 *         - $ref: "#/components/schemas/ReferralFormInput"
 *         - type: object
 *           properties:
 *             ID: { type: integer }
 *             ChildID: { type: integer }
 *             FormDate: { type: string, description: "ReReferralDate, or ReferralDate when there is none" }
 *             FormType: { type: string, example: Referral }
 */

/**
 * @swagger
 * /api/referral-forms/lookups/options:
 *   get:
 *     tags: [Referral Forms]
 *     summary: Option lists for the Referral form
 *     description: >
 *       Service coordinator types, languages, Yes/No, Custody, Educational Surrogate,
 *       CSHN, ethnicities (slstEthnicity), supervisory unions (slstSU), referral
 *       sources and referring concerns. The Custody, Educational Surrogate and CSHN
 *       codes are still to be confirmed against the legacy form.
 *     responses:
 *       200:
 *         description: Option lists
 */
router.get("/lookups/options", controller.options);

/**
 * @swagger
 * /api/referral-forms/{childId}:
 *   get:
 *     tags: [Referral Forms]
 *     summary: Get the client and all of their Referral forms
 *     parameters:
 *       - { in: path, name: childId, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Client and forms (newest referral first)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 client: { $ref: "#/components/schemas/Client" }
 *                 forms:
 *                   type: array
 *                   items: { $ref: "#/components/schemas/ReferralForm" }
 *       404:
 *         $ref: "#/components/responses/NotFound"
 *   post:
 *     tags: [Referral Forms]
 *     summary: Create a Referral form
 *     parameters:
 *       - { in: path, name: childId, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: "#/components/schemas/ReferralFormInput" }
 *     responses:
 *       201:
 *         description: The saved form
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/ReferralForm" }
 *       400:
 *         $ref: "#/components/responses/BadRequest"
 *       404:
 *         $ref: "#/components/responses/NotFound"
 */
router.get("/:childId", controller.get);
router.post("/:childId", controller.create);

/**
 * @swagger
 * /api/referral-forms/{childId}/defaults:
 *   get:
 *     tags: [Referral Forms]
 *     summary: Prefill values for a new Referral form
 *     description: Region from the latest Referral form, falling back to the client.
 *     parameters:
 *       - { in: path, name: childId, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Default values
 *       404:
 *         $ref: "#/components/responses/NotFound"
 */
router.get("/:childId/defaults", controller.defaults);

/**
 * @swagger
 * /api/referral-forms/{childId}/{id}:
 *   get:
 *     tags: [Referral Forms]
 *     summary: Get one Referral form
 *     parameters:
 *       - { in: path, name: childId, required: true, schema: { type: integer } }
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: The form
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/ReferralForm" }
 *       404:
 *         $ref: "#/components/responses/NotFound"
 *   put:
 *     tags: [Referral Forms]
 *     summary: Update a Referral form (partial)
 *     parameters:
 *       - { in: path, name: childId, required: true, schema: { type: integer } }
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: "#/components/schemas/ReferralFormInput" }
 *     responses:
 *       200:
 *         description: The saved form
 *         content:
 *           application/json:
 *             schema: { $ref: "#/components/schemas/ReferralForm" }
 *       400:
 *         $ref: "#/components/responses/BadRequest"
 *       404:
 *         $ref: "#/components/responses/NotFound"
 *   delete:
 *     tags: [Referral Forms]
 *     summary: Delete a Referral form
 *     parameters:
 *       - { in: path, name: childId, required: true, schema: { type: integer } }
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       200:
 *         description: Deleted
 *       404:
 *         $ref: "#/components/responses/NotFound"
 */
router.get("/:childId/:id", controller.getOne);
router.put("/:childId/:id", controller.update);
router.delete("/:childId/:id", controller.remove);

export default router;
