import Anthropic from "@anthropic-ai/sdk";
import * as fs from "node:fs";
import * as path from "node:path";

// ---------------------------------------------------------------------------
// Types (mirroring database.ts)
// ---------------------------------------------------------------------------

type CefrLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
type ArticleTopic =
  | "technology"
  | "health"
  | "travel"
  | "business"
  | "culture"
  | "sports"
  | "science"
  | "food";

interface VocabularyItem {
  word: string;
  definition: string;
}

interface GeneratedArticle {
  cefr_level: CefrLevel;
  topic: ArticleTopic;
  title: string;
  body: string;
  vocabulary: VocabularyItem[];
  discussion_questions: string[];
  word_count: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const TOPICS: ArticleTopic[] = [
  "technology",
  "health",
  "travel",
  "business",
  "culture",
  "sports",
  "science",
  "food",
];

const WORD_COUNT_BY_LEVEL: Record<CefrLevel, number> = {
  A1: 80,
  A2: 120,
  B1: 180,
  B2: 250,
  C1: 350,
  C2: 450,
};

const LEVEL_GUIDELINES: Record<CefrLevel, string> = {
  A1: `CEFR A1 (Beginner):
- Use only the most common everyday words (about 500-word vocabulary)
- Simple present tense and basic "to be" / "to have"
- Very short sentences (5-8 words each)
- Concrete, familiar topics only
- No idioms, no phrasal verbs
- Repeat key vocabulary for reinforcement`,

  A2: `CEFR A2 (Elementary):
- Common everyday vocabulary (about 1000-word vocabulary)
- Simple present, past, and future tenses
- Short sentences (8-12 words each)
- Simple connectors: and, but, because, so
- No complex grammar or rare words
- Occasional simple phrasal verbs (look at, get up)`,

  B1: `CEFR B1 (Intermediate):
- Broader vocabulary including some abstract words (~2000 words)
- All basic tenses including present perfect and conditionals (first/second)
- Medium-length sentences (10-15 words)
- Connectors: however, although, therefore, in addition
- Some common idioms and phrasal verbs
- Can express opinions and give reasons`,

  B2: `CEFR B2 (Upper-Intermediate):
- Wide vocabulary including topic-specific terminology (~4000 words)
- Complex grammar: passive voice, reported speech, mixed conditionals
- Varied sentence length (12-20 words)
- Sophisticated connectors: nevertheless, furthermore, consequently
- Idiomatic expressions and nuanced vocabulary
- Abstract concepts and hypothetical situations`,

  C1: `CEFR C1 (Advanced):
- Extensive vocabulary including academic and professional terms (~8000 words)
- All grammar structures including subjunctive, inversion, cleft sentences
- Complex sentences with multiple clauses (15-25 words)
- Subtle distinctions in meaning, register awareness
- Natural use of idioms, collocations, and phrasal verbs
- Can discuss complex abstract ideas fluently`,

  C2: `CEFR C2 (Mastery):
- Near-native vocabulary range including rare/literary words (~16000 words)
- Complete mastery of all grammar including stylistic inversions
- Sophisticated, varied sentence structures (any length)
- Nuanced, precise word choices; awareness of connotation and register
- Natural use of humor, irony, understatement
- Complex argumentation and rhetorical devices`,
};

const ARTICLES_PER_COMBO = 10;
const API_DELAY_MS = 500;
const MAX_RETRIES = 3;

// ---------------------------------------------------------------------------
// CLI argument parsing
// ---------------------------------------------------------------------------

interface CliArgs {
  dryRun: boolean;
  levelFilter: CefrLevel | null;
}

function parseArgs(): CliArgs {
  const args = process.argv.slice(2);
  const result: CliArgs = { dryRun: false, levelFilter: null };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dry-run") {
      result.dryRun = true;
    } else if (args[i] === "--level" && args[i + 1]) {
      const level = args[i + 1].toUpperCase() as CefrLevel;
      if (!LEVELS.includes(level)) {
        console.error(`Invalid level: ${args[i + 1]}. Must be one of: ${LEVELS.join(", ")}`);
        process.exit(1);
      }
      result.levelFilter = level;
      i++;
    }
  }

  return result;
}

// ---------------------------------------------------------------------------
// Prompt builder
// ---------------------------------------------------------------------------

function buildPrompt(level: CefrLevel, topic: ArticleTopic, articleIndex: number): string {
  const wordCount = WORD_COUNT_BY_LEVEL[level];
  const guidelines = LEVEL_GUIDELINES[level];

  return `You are an expert English language education content creator. Generate a discussion article for English learners.

LEVEL: ${level}
TOPIC: ${topic}
TARGET WORD COUNT: approximately ${wordCount} words
ARTICLE NUMBER: ${articleIndex + 1} of 10 for this level/topic combination (make it unique and different from typical articles)

LEVEL GUIDELINES:
${guidelines}

REQUIREMENTS:
1. "title": An engaging, thought-provoking discussion title appropriate for ${level} level
2. "body": The article text, approximately ${wordCount} words. Must strictly follow the level guidelines above.
3. "vocabulary": An array of 3-5 key vocabulary items. Each item has "word" (string) and "definition" (a simple, clear definition appropriate for ${level} learners). Choose words that appear in the article body.
4. "discussion_questions": An array of exactly 3 open-ended questions that encourage conversation about the article's topic. Questions must be appropriate for ${level} level speakers.

OUTPUT FORMAT:
Return ONLY valid JSON with this exact structure (no markdown, no code fences, no extra text):
{
  "title": "string",
  "body": "string",
  "vocabulary": [{"word": "string", "definition": "string"}],
  "discussion_questions": ["string", "string", "string"]
}`;
}

// ---------------------------------------------------------------------------
// API call with retry
// ---------------------------------------------------------------------------

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callClaudeWithRetry(
  client: Anthropic,
  level: CefrLevel,
  topic: ArticleTopic,
  articleIndex: number
): Promise<GeneratedArticle | null> {
  const prompt = buildPrompt(level, topic, articleIndex);

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 2048,
        messages: [{ role: "user", content: prompt }],
      });

      const textBlock = response.content.find((block) => block.type === "text");
      if (!textBlock || textBlock.type !== "text") {
        throw new Error("No text block in response");
      }

      // Strip potential markdown fences
      let rawJson = textBlock.text.trim();
      if (rawJson.startsWith("```")) {
        rawJson = rawJson.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
      }

      const parsed = JSON.parse(rawJson);

      // Validate structure
      if (
        typeof parsed.title !== "string" ||
        typeof parsed.body !== "string" ||
        !Array.isArray(parsed.vocabulary) ||
        !Array.isArray(parsed.discussion_questions)
      ) {
        throw new Error("Response JSON does not match expected schema");
      }

      if (parsed.vocabulary.length < 3 || parsed.vocabulary.length > 5) {
        throw new Error(`Expected 3-5 vocabulary items, got ${parsed.vocabulary.length}`);
      }

      for (const item of parsed.vocabulary) {
        if (typeof item.word !== "string" || typeof item.definition !== "string") {
          throw new Error("Vocabulary item missing word or definition");
        }
      }

      if (parsed.discussion_questions.length !== 3) {
        throw new Error(`Expected 3 discussion questions, got ${parsed.discussion_questions.length}`);
      }

      const wordCount = parsed.body.split(/\s+/).filter(Boolean).length;

      const article: GeneratedArticle = {
        cefr_level: level,
        topic,
        title: parsed.title,
        body: parsed.body,
        vocabulary: parsed.vocabulary,
        discussion_questions: parsed.discussion_questions,
        word_count: wordCount,
      };

      return article;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`  ⚠ Attempt ${attempt}/${MAX_RETRIES} failed: ${errorMessage}`);

      if (attempt < MAX_RETRIES) {
        const backoffMs = Math.pow(2, attempt) * 1000;
        console.log(`  Retrying in ${backoffMs / 1000}s...`);
        await sleep(backoffMs);
      }
    }
  }

  return null;
}

// ---------------------------------------------------------------------------
// SQL escaping
// ---------------------------------------------------------------------------

function escapeSql(value: string): string {
  return value.replace(/'/g, "''");
}

function articleToInsertSql(article: GeneratedArticle): string {
  const vocabJson = JSON.stringify(article.vocabulary);
  const questionsJson = JSON.stringify(article.discussion_questions);

  return `INSERT INTO articles (cefr_level, topic, title, body, vocabulary, discussion_questions, word_count)
VALUES ('${escapeSql(article.cefr_level)}', '${escapeSql(article.topic)}', '${escapeSql(article.title)}', '${escapeSql(article.body)}', '${escapeSql(vocabJson)}'::jsonb, '${escapeSql(questionsJson)}'::jsonb, ${article.word_count});`;
}

// ---------------------------------------------------------------------------
// Build job list
// ---------------------------------------------------------------------------

interface Job {
  level: CefrLevel;
  topic: ArticleTopic;
  articleIndex: number;
}

function buildJobList(args: CliArgs): Job[] {
  const jobs: Job[] = [];
  const levels = args.levelFilter ? [args.levelFilter] : LEVELS;

  if (args.dryRun) {
    // 1 article per level, first topic only
    for (const level of levels) {
      jobs.push({ level, topic: TOPICS[0], articleIndex: 0 });
    }
  } else {
    for (const level of levels) {
      for (const topic of TOPICS) {
        for (let i = 0; i < ARTICLES_PER_COMBO; i++) {
          jobs.push({ level, topic, articleIndex: i });
        }
      }
    }
  }

  return jobs;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  const args = parseArgs();
  const jobs = buildJobList(args);

  console.log("=".repeat(60));
  console.log("LevelUp English — Article Generator");
  console.log("=".repeat(60));

  if (args.dryRun) {
    console.log("MODE: Dry run (1 article per level)");
  }
  if (args.levelFilter) {
    console.log(`FILTER: Level ${args.levelFilter} only`);
  }

  console.log(`TOTAL ARTICLES TO GENERATE: ${jobs.length}`);
  console.log("=".repeat(60));

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ERROR: ANTHROPIC_API_KEY environment variable is not set.");
    console.error("Set it with: export ANTHROPIC_API_KEY=sk-ant-...");
    process.exit(1);
  }

  const client = new Anthropic();

  const articles: GeneratedArticle[] = [];
  let failures = 0;
  const startTime = Date.now();

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    console.log(
      `Generating article ${i + 1}/${jobs.length}: ${job.level} / ${job.topic} (#${job.articleIndex + 1})...`
    );

    const article = await callClaudeWithRetry(client, job.level, job.topic, job.articleIndex);

    if (article) {
      articles.push(article);
      console.log(`  ✓ "${article.title}" (${article.word_count} words)`);
    } else {
      failures++;
      console.error(`  ✗ FAILED after ${MAX_RETRIES} retries — skipping`);
    }

    // Rate-limit delay (skip after last job)
    if (i < jobs.length - 1) {
      await sleep(API_DELAY_MS);
    }
  }

  // ---------------------------------------------------------------------------
  // Write outputs
  // ---------------------------------------------------------------------------

  const projectRoot = path.resolve(__dirname, "..");

  // 1. SQL file
  const sqlPath = path.join(projectRoot, "supabase", "seed-articles.sql");
  const sqlLines = [
    "-- Auto-generated by scripts/generate-articles.ts",
    `-- Generated: ${new Date().toISOString()}`,
    `-- Total articles: ${articles.length}`,
    "",
    ...articles.map(articleToInsertSql),
    "",
  ];
  fs.writeFileSync(sqlPath, sqlLines.join("\n"), "utf-8");
  console.log(`\nSQL output written to: ${sqlPath}`);

  // 2. JSON file
  const jsonPath = path.join(projectRoot, "src", "data", "articles.json");
  fs.writeFileSync(jsonPath, JSON.stringify(articles, null, 2), "utf-8");
  console.log(`JSON output written to: ${jsonPath}`);

  // ---------------------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------------------

  const elapsedMs = Date.now() - startTime;
  const elapsedMin = Math.floor(elapsedMs / 60000);
  const elapsedSec = Math.floor((elapsedMs % 60000) / 1000);

  console.log("\n" + "=".repeat(60));
  console.log("SUMMARY");
  console.log("=".repeat(60));
  console.log(`Total generated: ${articles.length}`);
  console.log(`Failures:        ${failures}`);
  console.log(`Time elapsed:    ${elapsedMin}m ${elapsedSec}s`);

  // Breakdown by level
  console.log("\nBreakdown by level:");
  for (const level of LEVELS) {
    const count = articles.filter((a) => a.cefr_level === level).length;
    if (count > 0) {
      console.log(`  ${level}: ${count} articles`);
    }
  }

  console.log("=".repeat(60));

  if (failures > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
