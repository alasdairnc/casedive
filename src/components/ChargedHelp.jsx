import { useTheme } from "../lib/ThemeContext.jsx";
import Button from "./ui/Button.jsx";
import { RADIUS } from "../lib/ui.js";

// Justice Canada's page, which links to the plan in every province and territory.
export const LEGAL_AID_URL =
  "https://www.justice.gc.ca/eng/fund-fina/gov-gouv/aid-aide/index.html";

export const CHARGED_HEADING_ID = "cd-charged-heading";

// Next steps for someone who is facing charges, not studying them. General
// information only: it has to hold in every province and for every scenario.
export default function ChargedHelp({ style }) {
  const t = useTheme();
  return (
    <section
      aria-labelledby={CHARGED_HEADING_ID}
      style={{
        border: `1px solid ${t.border}`,
        borderRadius: RADIUS.lg,
        background: t.bgAlt,
        padding: "16px 20px",
        fontFamily: "var(--font-body)",
        fontSize: 14,
        lineHeight: 1.6,
        color: t.textSecondary,
        ...style,
      }}
    >
      <h2
        id={CHARGED_HEADING_ID}
        // Focused by the landing page link, so keyboard users carry on from here.
        tabIndex={-1}
        style={{
          margin: "0 0 8px",
          fontFamily: "var(--font-body)",
          fontSize: 15,
          fontWeight: 600,
          lineHeight: 1.4,
          color: t.text,
        }}
      >
        Have you, or someone you know, been arrested or charged?
      </h2>
      <ul
        style={{
          margin: 0,
          paddingLeft: 18,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <li>
          Anyone under arrest has the right to talk to a lawyer. If they
          don&apos;t have one, they can ask police for duty counsel, a lawyer
          who gives free advice.
        </li>
        <li>
          Someone held by police has to be brought before a justice within 24
          hours, or as soon as possible if no justice is available. That is
          where release on bail comes up.
        </li>
        <li>
          Go to every court date on the papers from police. Missing one can lead
          to another charge. Call legal aid before the first one, or ask for
          duty counsel at the courthouse.
        </li>
        <li>
          CaseDive can&apos;t tell you how to plead or what will happen in your
          case. A lawyer can.
        </li>
      </ul>
      <Button
        variant="link"
        size="sm"
        href={LEGAL_AID_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={{ marginTop: 8, fontSize: 14, minHeight: 36 }}
      >
        Find legal aid in your province ↗
      </Button>
    </section>
  );
}

// Under the search-limit message: someone facing a charge shouldn't be left
// waiting an hour with nowhere to go.
export function SearchLimitHelp() {
  const t = useTheme();
  return (
    <div style={{ marginTop: 12 }}>
      <p
        style={{
          fontFamily: "var(--font-body)",
          fontSize: 14,
          color: t.textSecondary,
          lineHeight: 1.6,
          margin: 0,
        }}
      >
        Facing a charge and need help now? Legal aid can help if you qualify,
        and duty counsel at the courthouse gives free advice.
      </p>
      <Button
        variant="link"
        size="sm"
        href={LEGAL_AID_URL}
        target="_blank"
        rel="noopener noreferrer"
        style={{ marginTop: 4, fontSize: 14, minHeight: 36 }}
      >
        Find legal aid in your province ↗
      </Button>
    </div>
  );
}
