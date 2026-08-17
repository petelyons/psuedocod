import { readFileSync } from "node:fs";

import react from "@vitejs/plugin-react";
import { imageSize } from "image-size";
import type { Plugin } from "vitest/config";
import { defineConfig } from "vitest/config";

const IMAGE_EXTENSIONS = /\.(png|jpe?g|gif|webp|avif)$/;

/**
 * Next's build turns an image import into a StaticImageData object, but Vite
 * turns it into a URL string — so `next/image` renders without dimensions and
 * throws. This resolves image imports to the same shape Next produces, reading
 * the real width and height off the file.
 */
function nextStaticImages(): Plugin {
  return {
    name: "next-static-images",
    enforce: "pre",
    load(id) {
      const filePath = id.split("?")[0];
      if (!IMAGE_EXTENSIONS.test(filePath)) return null;

      const { width, height } = imageSize(readFileSync(filePath));

      return `export default ${JSON.stringify({
        src: filePath,
        width,
        height,
      })}`;
    },
  };
}

export default defineConfig({
  plugins: [react(), nextStaticImages()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
