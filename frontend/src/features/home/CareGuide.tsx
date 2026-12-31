const careItems = [
  ["Clean Regularly", "Wipe surfaces with a soft, dry cloth. For leather, use a damp cloth and mild soap; avoid soaking."],
  ["Store Properly", "Keep products in their original packaging away from direct sunlight and moisture."],
  ["Handle With Care", "Avoid dropping or exposing items to extreme temperatures or harsh chemicals."],
];

export const CareGuide = () => (
  <section className="bg-navy px-5 py-16 text-white/80">
    <div className="mx-auto max-w-3xl space-y-3">
      <h2 className="text-rise mb-6 text-center text-xl font-black text-white">Product Care 101</h2>
      {careItems.map(([title, desc]) => (
        <details key={title} className="rounded-xl border border-white/10 bg-white/5 p-4">
          <summary className="cursor-pointer text-sm font-bold text-white">{title}</summary>
          <p className="text-rise mt-2 text-sm">{desc}</p>
        </details>
      ))}
    </div>
  </section>
);
