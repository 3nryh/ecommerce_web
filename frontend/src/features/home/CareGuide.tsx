const careItems = [["Clean Your Strap", "Wipe leather with a dry cloth weekly. For metal, warm soapy water and a soft brush."], ["Service Interval", "Automatic watches need servicing every 3-5 years. Quartz, when the battery dies."], ["Water Resistance", "30M = splash only. 100M+ = swimming. Always check the crown is sealed."]];

export const CareGuide = () => (
  <section className="bg-[#333a4a] px-5 py-16 text-[#d0d5e0]">
    <div className="mx-auto max-w-3xl space-y-3">
      <h2 className="mb-6 text-center text-xl font-black">Watch Care 101</h2>
      {careItems.map(([title, desc]) => (
        <details key={title} className="rounded-xl border border-[#4a5268] bg-[#3d4558] p-4">
          <summary className="cursor-pointer text-sm font-bold">{title}</summary>
          <p className="mt-2 text-sm">{desc}</p>
        </details>
      ))}
    </div>
  </section>
);
