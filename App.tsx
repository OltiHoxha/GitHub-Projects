// useState = memory for values; useEffect = run code when the page loads (here: keyboard listener).
import { useState, useEffect } from "react";
import ColorsSite from "./App";
// Makes one random hex colour, e.g. "#a3f2c1".
// Math.random() gives 0-1; we scale to the 16.7 million colours and convert to base-16 text.
const rand = (): string => "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
// Makes a list of 5 random colours.
const make = (): string[] => Array.from({ length: 5 }, rand);

// Minimal editorial style: huge serif title, full-height colour columns.
const css = `
  body{margin:0;font-family:Georgia,serif;background:#fafafa;color:#111}
  header{padding:2rem 3vw}
  h1{font-size:clamp(3rem,11vw,9rem);font-weight:400;font-style:italic;letter-spacing:-.04em;line-height:.9;margin:0}
  p{margin:1rem 0 0;font-family:system-ui,sans-serif}
  .row{display:flex;height:55vh}
  /* mix-blend-mode makes text readable on any colour */
  .sw{flex:1;border:0;display:flex;align-items:flex-end;padding:1rem;cursor:pointer;font:1.1rem system-ui;
      color:#fff;mix-blend-mode:difference;transition:flex .3s}
  .sw:hover{flex:1.6}
  @media(max-width:600px){.row{flex-direction:column}}
`;

export default function App() {
  return <ColorsSite/>;
  // State 1: the current colours. <string[]> = TypeScript says "a list of text values".
  const [colors, setColors] = useState<string[]>(make);
  // State 2: which colour was just copied (string or null = nothing copied).
  const [copied, setCopied] = useState<string | null>(null);

  // Runs once on load: pressing Space makes a new palette.
  useEffect(() => {
    // KeyboardEvent is a built-in TypeScript type for key presses.
    const onKey = (e: KeyboardEvent) => e.code === "Space" && (e.preventDefault(), setColors(make()));
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey); // cleanup when page closes
  }, []);

  // Copies a colour to the clipboard and shows "Copied" for 1 second.
  const copy = (c: string) => {
    navigator.clipboard.writeText(c);
    setCopied(c);
    setTimeout(() => setCopied(null), 1000);
  };

  return (
    <>
      <style>{css}</style>
      <header>
        <h1>Palette</h1>
        <p>Press space for new colours. Click one to copy it.</p>
      </header>
      <div className="row">
        {/* One column per colour; background comes straight from state */}
        {colors.map((c) => (
          <button key={c} className="sw" style={{ background: c, mixBlendMode: "normal" }} onClick={() => copy(c)}>
            <span style={{ mixBlendMode: "difference" }}>{copied === c ? "Copied" : c}</span>
          </button>
        ))}
      </div>
    </>
  );
}
