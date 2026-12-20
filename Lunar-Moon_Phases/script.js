    // The 8 classic phase names, in order
    const names = ["New moon","Waxing crescent","First quarter","Waxing gibbous",
                   "Full moon","Waning gibbous","Last quarter","Waning crescent"];
    // Grab the elements we need to change
    const slider = document.getElementById("slider");
    const shade  = document.getElementById("shade");
    const label  = document.getElementById("name");

    // Draws a phase; p is a number from 0 (new) to 1 (back to new)
    function draw(p) {
      // First half: shadow slides off to the left. Second half: it slides back in from the right.
      const x = p < .5 ? -p * 200 : (1 - p) * 200;
      shade.style.transform = `translateX(${x}%)`;
      // Pick the matching name from the list
      label.textContent = names[Math.round(p * 8) % 8];
    }

    // Redraw whenever the slider moves
    slider.oninput = () => draw(slider.value / 100);

    // Real moon: count days since a known new moon (Jan 6, 2000), wrap by the 29.53-day cycle
    document.getElementById("today").onclick = () => {
      const days = Date.now() / 864e5 - 10962.6;
      const p = (((days % 29.530588) + 29.530588) % 29.530588) / 29.530588;
      slider.value = p * 100;   // move the slider to match
      draw(p);
    };

    draw(.5); // Start on a full moon