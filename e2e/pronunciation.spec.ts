import { test, expect } from "@playwright/test";

test.describe("PronunciationButton", () => {
  test("PronunciationButton component file exists in codebase", async () => {
    // Verify the component source file exists
    const fs = await import("fs");
    const componentPath =
      "src/components/ui/PronunciationButton.tsx";
    expect(fs.existsSync(componentPath)).toBe(true);
  });

  test("PronunciationButton exports a named function component", async () => {
    // Verify the component exports the expected function
    const fs = await import("fs");
    const content = fs.readFileSync(
      "src/components/ui/PronunciationButton.tsx",
      "utf-8"
    );
    expect(content).toContain("export function PronunciationButton");
    expect(content).toContain("PronunciationButtonProps");
  });

  test("PronunciationButton is used in vocabulary or call pages", async ({
    page,
  }) => {
    // The vocabulary page uses PronunciationButton — verify import exists in source
    const fs = await import("fs");
    const vocabSource = fs.readFileSync(
      "src/app/vocabulary/page.tsx",
      "utf-8"
    );
    expect(vocabSource).toContain("PronunciationButton");
  });
});
