import { useEffect, useRef, useState } from "react";
import Button from "./ui/Button.jsx";

const RESET_MS = 2500;
const LABELS = {
  idle: "Copy citation",
  copied: "Copied",
  failed: "Couldn't copy",
};

export default function CopyCitationButton({ text, variant = "ghost", style }) {
  const [state, setState] = useState("idle");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async (e) => {
    // The card around it opens the case summary.
    e.stopPropagation();
    let next = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = "failed";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), RESET_MS);
  };

  return (
    <Button variant={variant} size="sm" onClick={copy} style={style}>
      <span aria-live="polite">{LABELS[state]}</span>
    </Button>
  );
}
