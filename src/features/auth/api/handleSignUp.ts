import "server-only";

import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { ZodError } from "zod";

import type { JournalCode } from "@/entities/error-journal";
import {
  protectJournalSecrets,
  recordJournalEvent,
  requestContext,
} from "@/entities/error-journal/server";
import { createAgentUser, identityExists } from "@/entities/user/server";

import { signUpRequestSchema } from "../model/schemas";
import {
  formSecrets,
  invalidFields,
  journalIdentity,
  readFormString,
  registrationJournalFields,
} from "./authJournal";

export async function handleSignUp(req: Request) {
  let json: unknown;

  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const secrets = formSecrets(json, ["password"]);
  const journalForm = registrationJournalFields(json, secrets);
  // Check the email as typed: a masked copy would index a different address.
  const identity = journalIdentity(readFormString(json, "email"), secrets);
  protectJournalSecrets(req, secrets, identity);
  function record(code: JournalCode<"signup">, fields?: string[]) {
    recordJournalEvent({
      category: "signup",
      code,
      ...(identity ? { emailIdentities: [identity] } : {}),
      details: {
        ...journalForm,
        ...(fields ? { fields } : {}),
        request: requestContext(req, secrets),
      },
    });
  }

  let body: z.output<typeof signUpRequestSchema>;
  try {
    if (
      json &&
      typeof json === "object" &&
      "website" in json &&
      typeof json.website === "string" &&
      json.website.length > 0
    ) {
      return NextResponse.json({ success: true }, { status: 201 });
    }
    body = signUpRequestSchema.parse(json);
  } catch (error) {
    if (error instanceof ZodError) {
      record("SIGNUP_VALIDATION_FAILED", invalidFields(error.issues, signUpRequestSchema.shape));
      return NextResponse.json({ error: "VALIDATION_FAILED" }, { status: 400 });
    }
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  const companyName = body.companyName?.trim();
  const legalCompanyName = body.legalCompanyName?.trim();
  const phone = body.phone?.trim();
  const edrpou = body.edrpou?.trim();
  const city = body.city?.trim();
  const taxForm = body.taxForm;
  const password = body.password;
  const site = body.site?.trim() || undefined;

  if (
    !email ||
    !companyName ||
    !legalCompanyName ||
    !phone ||
    !edrpou ||
    !city ||
    !taxForm ||
    !password
  ) {
    const required = {
      email,
      companyName,
      legalCompanyName,
      phone,
      edrpou,
      city,
      taxForm,
      password,
    };
    record(
      "SIGNUP_VALIDATION_FAILED",
      Object.entries(required)
        .filter(([, value]) => !value)
        .map(([field]) => field),
    );
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }

  const existingUser = await identityExists("agentUser", email);

  if (existingUser) {
    record("SIGNUP_USER_EXISTS");
    return NextResponse.json({ error: "USER_ALREADY_EXISTS" }, { status: 409 });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const documentId = `agent.${randomUUID()}`;

  try {
    await createAgentUser(
      documentId,
      {
        email,
        companyName,
        legalCompanyName,
        phone,
        edrpou,
        city,
        taxForm,
        site,
        password: {
          plain: password,
          hash: passwordHash,
        },
      },
      {
        isApproved: false,
        crmSync: {
          status: "pending",
          attempts: 0,
          nextRetryAt: new Date().toISOString(),
        },
      },
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "statusCode" in error &&
      error.statusCode === 409
    ) {
      record("SIGNUP_USER_EXISTS");
      return NextResponse.json({ error: "USER_ALREADY_EXISTS" }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({ success: true }, { status: 201 });
}
