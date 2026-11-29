import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const sw = readFileSync(resolve(process.cwd(), "src/manual-sw.js"), "utf8");
const audio = readFileSync(resolve(process.cwd(), "src/lib/audio.ts"), "utf8");

describe("PWA audio cache policy", () => {
  it("does not precache the full audio library during install", () => {
    expect(sw).toContain('const assetPaths = ["images", "companions", "hanzi"]');
    expect(sw).not.toContain('const assetPaths = ["audio", "images", "companions", "hanzi"]');
  });

  it("keeps same-origin audio playable offline after first fetch", () => {
    expect(sw).toContain("cache.put(event.request, copy)");
    expect(sw).toContain('if (event.request.mode === "navigate")');
  });

  it("never stores a 206 partial response, which would break playback", () => {
    expect(sw).toContain("response.status === 200");
    expect(sw).not.toContain("if (response.ok && new URL(event.request.url).origin === location.origin)");
    expect(sw).toContain("缓存写失败不该影响这次播放");
  });

  it("warms the full audio file into the cache once playback starts", () => {
    expect(audio).toContain("warmAudioCache");
    expect(audio).toContain('{ cache: "force-cache" }');
  });

  it("warms bulky media after install through a message instead of blocking activation", () => {
    expect(sw).toContain('event.data.type === "CACHE_MEDIA"');
    expect(sw).toContain("async function warmMediaAssets()");
    const installBlock = sw.slice(sw.indexOf('addEventListener("install"'), sw.indexOf('addEventListener("activate"'));
    expect(installBlock).not.toContain("warmMediaAssets()");
  });
});
