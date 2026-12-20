// useState is React's "memory" for a component; when state changes, the screen updates.
import { useState } from "react";
// TypeScript: a TYPE describes the exact shape of our data, so mistakes are caught while typing.
type Method = { name: string; ratio: number; time: string };

// A typed list: every item MUST match the Method type (ratio = grams of water per 1 g coffee).
const methods: Method[] = [
  { name: "Espresso", ratio: 2, time: "28 sec" },
  { name: "V60", ratio: 16, time: "3 min" },
  { name: "French press", ratio: 14, time: "4 min" },
];

// All styling in one string: thick black borders + hard shadows = neo-brutalist look.
const css = `
  body{margin:0;background:#ffd93d;font-family:'Arial Black',Impact,sans-serif;color:#000}
  main{max-width:640px;margin:auto;padding:2rem 1rem}
  h1{font-size:clamp(4rem,16vw,8rem);line-height:.85;margin:0 0 2rem;text-transform:uppercase}
  .box{background:#fff;border:4px solid #000;box-shadow:8px 8px 0 #000;padding:1.5rem;margin-bottom:2rem}
  button{font:inherit;border:4px solid #000;background:#fff;padding:.7rem 1rem;margin:0 .5rem .5rem 0;cursor:pointer}
  button.on{background:#ff5c8a;box-shadow:4px 4px 0 #000}
  input{width:100%;accent-color:#000;height:2rem}
  .big{font-size:5rem;margin:0}
`;

export default function App() {
  // useState<number> = state that can only hold a number. [value, setterFunction]
  const [grams, setGrams] = useState<number>(18);
  // useState<Method> = state that must be one of our Method objects.
  const [m, setM] = useState<Method>(methods[0]);

  return (
    <main>
      <style>{css}</style>
      <h1>Brew<br />Ratio</h1>
      <div className="box">
        {/* One button per method; clicking saves that method in state */}
        {methods.map((x) => (
          <button key={x.name} className={x === m ? "on" : ""} onClick={() => setM(x)}>{x.name}</button>
        ))}
        <p>Coffee: {grams} g</p>
        {/* Slider updates "grams"; Number() converts the text value to a number */}
        <input type="range" min={10} max={60} value={grams} onChange={(e) => setGrams(Number(e.target.value))} />
      </div>
      {/* Result is calculated from state, so it updates instantly */}
      <div className="box">
        <p className="big">{grams * m.ratio} ml</p>
        <p>of water, brew for {m.time}.</p>
      </div>
    </main>
  );
}
