import { chromium, type Page, type Locator } from '@playwright/test';
import pino from 'pino';
import { formatPlanToInfix, solve24 } from '../solver/solver24.js';

const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: undefined,
  timestamp: false,
  messageKey: 'msg',
  formatters: {
    level: () => ({ }),
  },
  hooks: {
    logMethod(args, method) {
      if (args.length > 0 && typeof args[0] === 'string') {
        args[0] = `Jarvis: ${args[0]}`;
      } else if (args.length > 1 && typeof args[1] === 'string') {
        args[1] = `Jarvis: ${args[1]}`;
      }
      return method.apply(this, args as unknown as Parameters<typeof method>);
    },
  },
});
const STEP_DELAY_MS = Number.parseInt(process.env.STEP_DELAY_MS ?? '0', 10);

const URL = 'https://24multiplayer.vercel.app/speedrun';

type Tile = { index: number; value: number };

// Match integers, negatives, and simple fractions like 1/2 shown by the UI during intermediate steps
const TILE_TEXT_RE = /^-?\d+(?:\/\d+)?$/;
const getTileLocator = (page: Page): Locator => page.locator('button').filter({ hasText: TILE_TEXT_RE });

const readTiles = async (page: Page): Promise<Tile[]> => {
  const tileLocator = getTileLocator(page);
  const count = await tileLocator.count();
  const tiles: Tile[] = [];
  for (let i = 0; i < count; i += 1) {
    const text = (await tileLocator.nth(i).innerText()).trim();
    const num = Number(text.trim());
    if (Number.isFinite(num)) tiles.push({ index: i, value: num });
  }
  return tiles.slice(0, 4);
};

const waitForTileCount = async (page: Page, expected: number, timeoutMs = 10000): Promise<void> => {
  const start = Date.now();
  for (;;) {
    const count = await getTileLocator(page).count();
    if (count === expected) return;
    if (Date.now() - start > timeoutMs) {
      throw new Error(`Timeout waiting for ${expected} tiles; saw ${count}`);
    }
    await page.waitForTimeout(25);
  }
};

const clickOperator = async (page: Page, op: '+' | '-' | '*' | '/'): Promise<void> => {
  const exact = new RegExp(`^\\${op}$`);
  await page.getByRole('button', { name: exact }).click();
};

const waitForTileCountChange = async (
  page: Page,
  previousCount: number,
  timeoutMs = 600,
): Promise<number> => {
  const start = Date.now();
  for (;;) {
    const count = await getTileLocator(page).count();
    if (count !== previousCount) return count;
    if (Date.now() - start > timeoutMs) return count; // be permissive to avoid stalls on animations
    await page.waitForTimeout(20);
  }
};

const executeStepWithRetry = async (
  page: Page,
  round: number,
  order: number[],
  step: { leftIndex: number; rightIndex: number; op: '+' | '-' | '*' | '/' },
): Promise<number[]> => {
  const attempt = async (): Promise<boolean> => {
    const tilesLocator = getTileLocator(page);
    const beforeCount = await tilesLocator.count();
    const leftPos = order.indexOf(step.leftIndex);
    const rightPos = order.indexOf(step.rightIndex);
    if (leftPos < 0 || rightPos < 0) {
      throw new Error(`Index mapping failed for step ${JSON.stringify(step)} with order ${order}`);
    }
    logger.info(
      `round ${round}: execute step ${step.leftIndex} ${step.op} ${step.rightIndex} (positions ${leftPos} -> ${rightPos}); tiles=${beforeCount}`,
    );
    await tilesLocator.nth(leftPos).click();
    await clickOperator(page, step.op);
    await page.waitForTimeout(15);
    await tilesLocator.nth(rightPos).click();
    const afterCount = await waitForTileCountChange(page, beforeCount);
    const changed = afterCount !== beforeCount;
    if (changed) {
      logger.info(`round ${round}: step applied; tiles=${afterCount}`);
    } else {
      logger.info(`round ${round}: no change detected; retrying step`);
    }
    return changed;
  };

  // First attempt
  if (await attempt()) {
    return order.filter((id) => id !== step.leftIndex);
  }

  // Second attempt after small wait
  await page.waitForTimeout(40);
  if (await attempt()) {
    return order.filter((id) => id !== step.leftIndex);
  }

  // Fallback: re-read tile count and proceed optimistically by updating order
  logger.info(`round ${round}: proceeding despite no change (site may have transitioned)`);
  return order.filter((id) => id !== step.leftIndex);
};

const run = async (): Promise<void> => {
  const headless = (process.env.HEADLESS ?? 'true').toLowerCase() !== 'false';
  const browser = await chromium.launch({ headless });
  const context = await browser.newContext();
  const page = await context.newPage();
  logger.info('launching speedrun');
  logger.info(`open URL: ${URL}`);
  logger.info(`headless: ${headless}`);
  logger.info(`click delay: ${STEP_DELAY_MS}ms`);
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.getByText('Start Speedrun').click();
  await waitForTileCount(page, 4, 15000);
  logger.info('first puzzle ready (4 tiles visible)');

  for (let round = 1; round <= 10; round += 1) {
    logger.info(`round ${round}: waiting for new puzzle`);
    await waitForTileCount(page, 4, 5000);
    const tiles = await readTiles(page);
    const nums = tiles.map((t) => t.value);
    if (nums.length !== 4) {
      throw new Error(`Expected 4 tiles, found ${nums.length}`);
    }
    logger.info(`round ${round}: numbers = ${nums.join(', ')}. computing solution...`);
    const plan = solve24(nums);
    if (!plan) {
      throw new Error(`No solution found for tiles ${nums.join(',')}`);
    }
    const expr = formatPlanToInfix(nums, plan);
    logger.info(`round ${round}: solution = ${expr}`);

    // Execute with dynamic index mapping
    let order = [0, 1, 2, 3];
    for (const step of plan.steps) {
      order = await executeStepWithRetry(page, round, order, step);
      if (STEP_DELAY_MS > 0) await page.waitForTimeout(STEP_DELAY_MS);
    }

    // After completing a puzzle, wait until next puzzle spawns 4 tiles again
    await waitForTileCount(page, 4, 8000);
    logger.info(`round ${round}: puzzle complete; waiting for next`);
  }

  await browser.close();
};

run().catch((err) => {
  logger.error({ err }, 'speedrun failed');
  process.exit(1);
});
