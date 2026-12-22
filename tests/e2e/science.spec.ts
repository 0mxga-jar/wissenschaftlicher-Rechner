import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { start, press, type, expectResult, openMode } from './helpers';

const SHOTS = 'test-results/screenshots';
mkdirSync(SHOTS, { recursive: true });

test.beforeEach(async ({ page }) => {
  await start(page);
});

test('ENG wechselt zwischen Zehnerpotenz, SI-Vorsatz und normaler Anzeige', async ({ page }) => {
  await type(page, '47000=');
  await press(page, 'shift', 'exp');
  await expectResult(page, '47×10³');
  await press(page, 'shift', 'exp');
  await expectResult(page, '47 k');
  await press(page, 'shift', 'exp');
  await expectResult(page, '47000');
});

test('SI-Vorsätze liegen auf ALPHA + Ziffer', async ({ page }) => {
  // 4,7 k × 10 µ
  await type(page, '4,7');
  await press(page, 'alpha', '6');
  await type(page, '×10');
  await press(page, 'alpha', '4', 'exe');
  await expectResult(page, '47/1000');
});

test('neue Funktionen auf SHIFT + Ziffer', async ({ page }) => {
  await press(page, 'shift', '4');
  await type(page, '1024=');
  await expectResult(page, '10');
  await press(page, 'ac', 'shift', '7');
  await type(page, '60=');
  await expectResult(page, '2');
  await press(page, 'ac', 'shift', '5');
  await type(page, '5=');
  await expectResult(page, '24');
});

test('molare Masse aus einer Summenformel', async ({ page }, info) => {
  await type(page, '2×');
  await press(page, 'shift', '1');
  for (const e of ['C', '6', 'H', '1', '2', 'O', '6']) {
    await page.locator(/[A-Z]/.test(e) ? `[data-element="${e}"]` : `[data-mol="${e}"]`).first().click();
  }
  await expect(page.getByTestId('mol-formula')).toHaveText('C₆H₁₂O₆');
  await expect(page.getByTestId('mol-mass')).toHaveText('180,156 g/mol');
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-molmasse.png` });
  await page.locator('[data-mol="del"]').click();
  await expect(page.getByTestId('mol-formula')).toHaveText('C₆H₁₂O');
  await page.locator('[data-mol="6"]').click();
  await page.getByTestId('mol-insert').click();
  await press(page, 'exe');
  await expectResult(page, '360,312');
});

test('Antippen mit dem Finger: der Tipp, der einen Dialog öffnet, löst darin nichts aus', async ({ page }) => {
  await page.locator('[data-key="shift"]').tap();
  await page.locator('[data-key="1"]').tap();
  await page.waitForTimeout(400);
  await expect(page.getByTestId('mol-formula')).toContainText('Elemente und Anzahl antippen');
  // Android-App: derselbe Klick kommt dort mit detail 0 an
  const click = (pointerType: string) =>
    page
      .locator('[data-element="K"]')
      .first()
      .evaluate((el, p) => el.dispatchEvent(new PointerEvent('click', { pointerType: p, bubbles: true, cancelable: true })), pointerType);
  await click('touch');
  await expect(page.getByTestId('mol-formula')).toContainText('Elemente und Anzahl antippen');
  // Screenreader und Tastatur klicken ohne Berührung
  await click('');
  await expect(page.getByTestId('mol-formula')).toHaveText('K');
  await page.locator('[data-mol="ac"]').tap();
  // im Dialog selbst funktioniert Antippen
  await page.locator('[data-element="C"]').first().tap();
  await expect(page.getByTestId('mol-formula')).toHaveText('C');
  await page.getByTestId('overlay-close').tap();
  await page.locator('[data-key="cat"]').tap();
  await page.waitForTimeout(400);
  await expect(page.getByTestId('catalog')).toBeVisible();
  await page.locator('[data-action="t:erf("]').tap();
  await expect(page.getByTestId('catalog')).toHaveCount(0);
  await expect(page.getByTestId('entry')).toContainText('erf(');
});

test('Graph unterscheidet f und g ohne Farbe', async ({ page }, info) => {
  await openMode(page, 'table');
  await press(page, 'x', 'sq', 'exe');
  await type(page, '2');
  await press(page, 'x', 'exe');
  await page.locator('[data-chip="go-graph"]').click();
  await expect(page.locator('.g-line')).toHaveCount(2);
  const dash = await page.locator('.g-line').evaluateAll((els) => els.map((e) => getComputedStyle(e).strokeDasharray));
  expect(dash[0]).toBe('none');
  expect(dash[1]).not.toBe('none');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${SHOTS}/${info.project.name}-graph.png` });
});
