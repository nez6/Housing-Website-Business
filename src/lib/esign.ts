import { createHash } from "crypto";

// The federal E-SIGN Act (and the state UETA laws nearly every state has adopted) require, for a
// consumer transaction, that the signer first gets this kind of disclosure and affirmatively
// consents to sign electronically, before the signature is collected. This implements that consent
// step and the audit trail (who signed, when, from where, and a hash tying the signature to the
// exact text shown). It does not, by itself, make every clause in the lease enforceable in every
// state: landlord-tenant law (required disclosures, notice periods, deposit rules) still varies by
// state and city, and a licensed attorney should review the lease itself.
export const ESIGN_DISCLOSURE = [
  "You are being asked to sign this lease electronically instead of on paper.",
  "By checking the box below and signing, you agree to use an electronic signature and electronic records for this lease, and you confirm you can view, download and print this page.",
  "You have the right to request a paper copy at no charge, and the right to withdraw your consent to sign electronically before you sign, by contacting the landlord directly.",
  "Your electronic signature is as legally binding as a handwritten one.",
];

export const hashText = (text: string) => createHash("sha256").update(text).digest("hex");
