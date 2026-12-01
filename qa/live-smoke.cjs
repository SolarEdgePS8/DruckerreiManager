const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE);
(async () => {
  const password = process.env.GAME_PASSWORD;
  if (!password) throw Error("GAME_PASSWORD fehlt");
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage();
    const url = "https://solaredgeps8.github.io/DruckereiManager-Play/";
    await page.goto(url + "?qa=" + Date.now(), {waitUntil:"domcontentloaded"});
    await page.locator("#staticrypt-password").waitFor({state:"visible",timeout:30000});
    assert.equal(await page.locator("#scene").count(),0);
    console.log("PASS Passwortseite online; Spiel vor Login nicht vorhanden");
    let wrong = "incorrect-test-password-2026-unique";
    if (wrong === password) wrong += "-wrong";
    await page.locator("#staticrypt-password").fill(wrong);
    const rejected = page.waitForEvent("dialog", {timeout:30000}).then(async d=>{assert.match(d.message(),/Falsches Passwort/i); await d.accept()});
    await page.locator(".staticrypt-decrypt-button").click();
    await rejected;
    assert.equal(await page.locator("#scene").count(),0);
    console.log("PASS Falsches Passwort abgelehnt");
    await page.locator("#staticrypt-password").fill(password);
    await page.locator(".staticrypt-decrypt-button").click();
    await page.frameLocator("#workshop-frame").locator("#title-view h1").waitFor();
    await page.locator("#workshop-back").click();
    await page.locator("#scene [data-machine]").first().waitFor({state:"visible",timeout:30000});
    assert.match(await page.locator("#cash").innerText(),/45.000/);
    console.log("PASS Richtiges Passwort entschluesselt Spiel");
    await page.locator("[data-accept]").first().click();
    assert.match(await page.locator("#workstatus").innerText(),/1 laufende/);
    await page.locator("#next").click();
    assert.match(await page.locator("#day").innerText(),/Tag 2/);
    console.log("PASS Spiel im Browser bedienbar");
    await page.locator("#logout").click();
    await page.locator("#staticrypt-password").waitFor({state:"visible",timeout:30000});
    assert.equal(await page.locator("#scene").count(),0);
    console.log("PASS Abmeldung sperrt Spiel");
  } finally { await browser.close(); }
})().catch(err=>{ console.error("Browser test failed:",err.message);process.exitCode=1; });

// Release 0.3.0: trigger published-site verification; responsive.cjs is the current suite.
