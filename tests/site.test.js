const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

test("puzzle pool has valid puzzles for every difficulty", () => {
  const pool = readJson("puzzles/puzzle-pool.json");

  assert.equal(pool.format, "stack-beam-puzzle-pool-v2");
  assert.equal(pool.encoding.initialMap.empty, "0");
  assert.equal(pool.encoding.initialMap.fixedBlock, "B");

  const difficulties = ["easy", "normal", "hard"];
  const seenIds = new Set();

  for (const difficulty of difficulties) {
    assert.ok(Array.isArray(pool.puzzles[difficulty]));
    assert.ok(pool.puzzles[difficulty].length > 0);

    for (const puzzle of pool.puzzles[difficulty]) {
      assert.equal(typeof puzzle.id, "string");
      assert.equal(typeof puzzle.title, "string");
      assert.ok(!seenIds.has(puzzle.id), `duplicate puzzle id: ${puzzle.id}`);
      seenIds.add(puzzle.id);

      assert.equal(puzzle.initialMap.length, 16);
      for (const row of puzzle.initialMap) {
        assert.equal(row.length, 16);
        assert.match(row, /^[0B]+$/);
      }

      assert.equal(typeof puzzle.solutionNotation, "string");
      assert.ok(puzzle.solutionNotation.trim().length > 0);
    }
  }
});

test("every configured track points to an existing audio file", () => {
  const tracks = readJson("audio/tracks.json");

  for (const difficulty of ["easy", "normal", "hard"]) {
    assert.ok(Array.isArray(tracks[difficulty]));
    assert.ok(tracks[difficulty].length > 0);

    for (const track of tracks[difficulty]) {
      assert.equal(typeof track.title, "string");
      assert.equal(typeof track.src, "string");
      assert.ok(track.src.startsWith("/"));

      const file = path.join(root, track.src.replace(/^\/+/, ""));
      assert.equal(fs.existsSync(file), true, `missing track: ${track.src}`);
    }
  }
});

test("index references JavaScript and CSS assets that exist", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const assetPaths = [
    ...html.matchAll(/(?:src|href)="([^"]+)"/g),
  ]
    .map((match) => match[1])
    .filter((reference) => reference.startsWith("./assets/"));

  assert.ok(assetPaths.length >= 2);

  for (const reference of assetPaths) {
    const file = path.join(root, reference.replace(/^\.\//, ""));
    assert.equal(fs.existsSync(file), true, `missing asset: ${reference}`);
  }
});
