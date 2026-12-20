import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeEntities, htmlToText, isAllowedRecipeUrl, pageToRecipeText, recipeFromJsonLd } from "../lib/recipe-page.ts";

test("odkaz: jen veřejné http(s) adresy", () => {
  assert.ok(isAllowedRecipeUrl("https://www.recepty.cz/recept/svickova-1234"));
  assert.ok(isAllowedRecipeUrl("http://blog.example.com/gulas"));
  for (const bad of [
    "ftp://recepty.cz/a",
    "https://localhost/a",
    "http://127.0.0.1/admin",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/",
    "https://intranet/a",
    "https://server.internal/a",
    "https://user:pass@recepty.cz/",
    "https://recepty.cz:8080/a",
    "nesmysl",
  ])
    assert.equal(isAllowedRecipeUrl(bad), false, bad);
});

const jsonLdPage = `<html><head><script type="application/ld+json">
{"@context":"https://schema.org","@graph":[{"@type":"WebPage"},{"@type":["Recipe"],"name":"Svíčková &amp; knedlík",
"recipeYield":"4 porce","recipeIngredient":["1 kg hovězí svíčkové","200 ml smetany"],
"recipeInstructions":[{"@type":"HowToStep","text":"Maso orestujte."},{"@type":"HowToSection","itemListElement":[{"@type":"HowToStep","text":"Dušte 2 hodiny."}]}]}]}
</script></head><body><nav>Menu</nav><p>Reklama</p></body></html>`;

test("odkaz: recept ze schema.org JSON-LD", () => {
  const text = recipeFromJsonLd(jsonLdPage);
  assert.ok(text);
  assert.match(text, /^Svíčková & knedlík/);
  assert.match(text, /- 1 kg hovězí svíčkové/);
  assert.match(text, /1\. Maso orestujte\.\n2\. Dušte 2 hodiny\./);
  assert.doesNotMatch(text, /Reklama/);
});

test("odkaz: bez JSON-LD se vezme text stránky bez skriptů a menu", () => {
  const html = `<html><script>alert(1)</script><nav>Menu webu</nav><h1>Bábovka</h1><p>250 g mouky&nbsp;a 3 vejce.</p><style>p{}</style></html>`;
  assert.equal(recipeFromJsonLd(html), null);
  const text = pageToRecipeText(html);
  assert.equal(text, htmlToText(html));
  assert.match(text, /Bábovka\n250 g mouky a 3 vejce\./);
  assert.doesNotMatch(text, /alert|Menu webu/);
});

test("odkaz: HTML entity", () => {
  assert.equal(decodeEntities("a &amp; b &#269; &#x159; &quot;"), 'a & b č ř "');
});
