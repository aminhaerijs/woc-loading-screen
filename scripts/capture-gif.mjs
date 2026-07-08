import gifenc from "gifenc";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { readFile } from "fs/promises";

const { GIFEncoder, quantize, applyPalette } = gifenc;

const FRAME_MS = 16;
const FRAME_STEP = 2;

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputPath = path.join(rootDir, "loading.gif");

const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".png": "image/png",
};

function startServer() {
  return new Promise((resolve) => {
    const server = createServer(async (request, response) => {
      const pathname = new URL(request.url, "http://127.0.0.1").pathname;
      const requestPath = pathname === "/" ? "/index.html" : pathname;
      const filePath = path.join(rootDir, requestPath);
      const extension = path.extname(filePath);

      try {
        const content = await readFile(filePath);
        response.writeHead(200, { "Content-Type": MIME_TYPES[extension] || "application/octet-stream" });
        response.end(content);
      } catch {
        response.writeHead(404);
        response.end("Not found");
      }
    });

    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/?capture=1` });
    });
  });
}

function decodePng(buffer) {
  const png = PNG.sync.read(buffer);
  return { data: png.data, width: png.width, height: png.height };
}

async function captureFrames(pageUrl) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto(pageUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__loadingCapture);

  const cycleLength = await page.evaluate(() => window.__loadingCapture.getCycleLength());
  const frames = [];

  for (let frame = 0; frame < cycleLength; frame += FRAME_STEP) {
    await page.evaluate((nextFrame) => {
      window.__loadingCapture.setFrame(nextFrame);
    }, frame);
    await page.waitForTimeout(20);

    const screenshot = await page.screenshot({ type: "png" });
    frames.push({ buffer: screenshot, delay: FRAME_MS * FRAME_STEP });
  }

  await browser.close();
  return frames;
}

function buildGif(frames) {
  const encoder = GIFEncoder();
  const firstImage = decodePng(frames[0].buffer);

  for (const frame of frames) {
    const { data } = decodePng(frame.buffer);
    const palette = quantize(data, 256);
    const index = applyPalette(data, palette);
    encoder.writeFrame(index, firstImage.width, firstImage.height, {
      palette,
      delay: frame.delay,
    });
  }

  encoder.finish();
  return Buffer.from(encoder.bytes());
}

async function main() {
  const { server, url } = await startServer();

  try {
    const frames = await captureFrames(url);
    const gif = buildGif(frames);
    fs.writeFileSync(outputPath, gif);
    console.log(`Saved ${outputPath} (${frames.length} frames)`);
  } finally {
    server.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
