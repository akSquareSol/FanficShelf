import {
  detectHeaderRow,
  normalizeWordCount,
  normalizeRating,
  normalizeStatus,
  toRecords,
  parseUploadToRows,
} from "../src/services/importService.js";

describe("importService normalization", () => {
  test("normalizeWordCount supports K and M", () => {
    expect(normalizeWordCount("106K")).toBe(106000);
    expect(normalizeWordCount("1.2M")).toBe(1200000);
    expect(normalizeWordCount("12,345")).toBe(12345);
  });

  test("normalizeRating clamps 0-10", () => {
    expect(normalizeRating("9.5")).toBe(9.5);
    expect(normalizeRating("12")).toBe(10);
    expect(normalizeRating("-3")).toBe(0);
  });

  test("normalizeStatus maps common states", () => {
    expect(normalizeStatus("Completed")).toBe("Completed");
    expect(normalizeStatus("one shot")).toBe("One-shot");
    expect(normalizeStatus("WIP")).toBe("Ongoing");
  });
});

describe("header detection and mapping", () => {
  test("detectHeaderRow finds row containing header tokens", () => {
    const rows = [
      ["ALL FICS RATED 6-10"],
      ["random", "data"],
      ["Title", "Author", "Score", "Word Count", "URL"],
      ["Row1", "A", "9.1", "106K", "http://example.com"],
    ];
    const { headerIndex } = detectHeaderRow(rows);
    expect(headerIndex).toBe(2);
  });

  test("toRecords maps normalized headers and data", () => {
    const parsed = {
      rows: [
        ["header stub"],
        [
          "Title",
          "Author",
          "Rating",
          "Word Count",
          "URL",
          "Genre",
          "Tags",
          "Status",
          "Chapters",
          "Notes",
          "Language",
          "Date Published",
        ],
        [
          "My Fic",
          "Some Author",
          "9.7",
          "106K",
          "https://ao3.org/x",
          "Action; Adventure",
          "Crossover, OP",
          "Completed",
          "12",
          "Nice",
          "EN",
          "2020-01-02",
        ],
      ],
    };
    const { records } = toRecords(parsed);
    expect(records[0].Title).toBe("My Fic");
    expect(records[0].WordCount).toBe(106000);
    expect(records[0].Rating).toBe(9.7);
    expect(records[0].SourceURL).toContain("ao3");
    expect(records[0].Genre).toContain("Action");
    expect(records[0].Tags).toContain("Crossover");
    expect(records[0].Status).toBe("Completed");
    expect(records[0].Chapters).toBe(12);
  });
});
