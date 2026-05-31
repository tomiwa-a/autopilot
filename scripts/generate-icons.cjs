const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");

const svgPath = path.join(__dirname, "..", "icons", "icon.svg");
const svg = fs.readFileSync(svgPath, "utf8");
const sizes = [16, 32, 48, 128, 256];

for (const size of sizes) {
  const scaledSvg = svg
    .replace(/width="\d+"/, `width="${size}"`)
    .replace(/height="\d+"/, `height="${size}"`);

  const resvg = new Resvg(scaledSvg, {
    fitTo: { mode: "width", value: size },
  });
  const pngData = resvg.render();
  const pngBuffer = pngData.asPng();

  const outPath = path.join(__dirname, "..", "icons", `icon-${size}.png`);
  fs.writeFileSync(outPath, pngBuffer);
  console.log(`Generated icon-${size}.png (${pngBuffer.length} bytes)`);
}
