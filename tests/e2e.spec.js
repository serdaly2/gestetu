import { test, expect } from "@playwright/test";

test("ajouter un étudiant puis l’utiliser hors ligne", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await expect(page.locator("#liste li").first()).toBeVisible({
    timeout: 10000,
  });
  const effectifInitial = await page.locator("#liste li").count();
  expect(effectifInitial).toBeGreaterThanOrEqual(8);
  await page.click('a[href="#/ajout"]');
  const matricule = `GL3-${600 + Math.floor(Math.random() * 300)}`;
  const nomUnique = `TEST${600 + Math.floor(Math.random() * 300)}`;
  await page.fill("[name=matricule]", matricule);
  await page.fill("[name=nom]", nomUnique);
  await page.fill("[name=prenom]", "Josué");
  await page.click("#formulaire button[type=submit]");
  await expect(page.locator("#liste li")).toHaveCount(effectifInitial + 1);
  await page.fill("#recherche", nomUnique.toLowerCase());
  await expect(page.locator("#liste li")).toHaveCount(1);

  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator("#liste li")).toHaveCount(effectifInitial + 1);
  await expect(page.locator("#reseau")).toHaveText("Hors ligne");
});
