import { test, expect } from '@playwright/test';
import { start } from './helpers';

test('Antippen mit dem Finger: der Tipp, der einen Dialog öffnet, löst darin nichts aus', async ({ page }) => {
  await start(page);
  await page.locator('[data-key="cat"]').tap();
  await page.waitForTimeout(400);
  await expect(page.getByTestId('catalog')).toBeVisible();
  await page.getByTestId('overlay-close').tap();
  await expect(page.getByTestId('catalog')).toHaveCount(0);

  // Android-App: Klicks kommen dort ohne detail und in alten Versionen auch ohne pointerType an
  await page.locator('[data-key="cat"]').dispatchEvent('pointerdown', { pointerType: 'touch' });
  await page.locator('[data-action="t:cosh("]').dispatchEvent('click');
  await expect(page.getByTestId('catalog')).toBeVisible();

  // Screenreader und Tastatur klicken ohne Berührung davor
  await page.waitForTimeout(1000);
  await page.locator('[data-action="t:cosh("]').dispatchEvent('click');
  await expect(page.getByTestId('catalog')).toHaveCount(0);
  await expect(page.getByTestId('entry')).toContainText('cosh(');
});
