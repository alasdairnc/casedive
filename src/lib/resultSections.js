// The groups a result is shown in, on the page and in the PDF.

const CRIMINAL_CODE = { key: "criminal_code", label: "Criminal Code" };
// Next to the Criminal Code because it holds offences too: the CDSA and YCJA.
const OTHER_STATUTES = { key: "civil_law", label: "Other Statutes" };
const REST = [
  { key: "case_law", label: "Case Law" },
  { key: "charter", label: "Charter Rights" },
];

// The drug offences: possession, trafficking, import and export, production.
const DRUG_OFFENCE =
  /(?:\bCDSA\b|controlled drugs and substances act).*\bs\.?\s*[4-7](?![\d.])/i;

// Charges that come along with a drug charge: property obtained by crime,
// laundering, breaching conditions, obstructing police. Anything else, such as
// robbery or a gun, may be the main charge, so it keeps the Criminal Code first.
const SIDE_CHARGE = /^s\.?\s*(?:354|355|462\.31|145|129)(?![\d.])/i;

const citations = (items) =>
  Array.isArray(items) ? items.map((item) => String(item?.citation || "")) : [];

const hasCharge = (items) =>
  Array.isArray(items) &&
  items.some((item) => item?.charge_status === "charged");

// The group holding the main charge goes first: the one someone says they were
// charged with, or else the likeliest.
export function orderedSections(data) {
  const drugsCharged = hasCharge(data?.civil_law);
  if (drugsCharged !== hasCharge(data?.criminal_code)) {
    return drugsCharged
      ? [OTHER_STATUTES, CRIMINAL_CODE, ...REST]
      : [CRIMINAL_CODE, OTHER_STATUTES, ...REST];
  }
  const drugsLead =
    citations(data?.civil_law).some((c) => DRUG_OFFENCE.test(c)) &&
    citations(data?.criminal_code).every((c) => SIDE_CHARGE.test(c.trim()));
  return drugsLead
    ? [OTHER_STATUTES, CRIMINAL_CODE, ...REST]
    : [CRIMINAL_CODE, OTHER_STATUTES, ...REST];
}
