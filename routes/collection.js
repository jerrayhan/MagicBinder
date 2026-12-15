const express = require("express");
const { requireUser } = require("./accounts");
const router = express.Router();
const apiUrl = "https://api.scryfall.com";
// https://stackoverflow.com/questions/136505/searching-for-uuids-in-text-with-regex
const cardUUIDPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function fetchCardData(path) {
  // https://scryfall.com/docs/faqs/i-m-having-trouble-accessing-the-scryfall-api-or-i-m-blocked-17
  // https://developer.mozilla.org/en-US/docs/Web/API/Response/ok
  const response = await fetch(apiUrl + path, {
    headers: { "User-Agent": "TCGCollector/1.0", Accept: "application/json" },
  });
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error("Scryfall returned HTTP " + response.status);
  return response.json();
}

function cardDetails(card) {
  // https://scryfall.com/docs/api/cards
  return {
    cardUUID: card.id,
    name: card.name,
    setName: card.set_name,
    rarity: card.rarity,
    type: card.type_line,
    imageUrl:
      card.image_uris?.normal || card.card_faces?.[0]?.image_uris?.normal,
    sourceUrl: card.scryfall_uri,
  };
}

router.use(requireUser);
router.get("/", (req, res) => {
  res.redirect("/collection/search");
});
router.get("/search", async (req, res) => {
  const { q = "" } = req.query;
  const query = typeof q === "string" ? q.trim() : "";
  const variables = { searchPage: true, query, cards: [], error: "" };
  if (!query) return res.render("collection", variables);
  try {
    //https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/encodeURIComponent
    const result = await fetchCardData(
      "/cards/search?q=" + encodeURIComponent(query),
    );
    if (result) {
      variables.cards = result.data.slice(0, 12).map(cardDetails);
    }
  } catch (err) {
    console.error("Scryfall search failed:", err.message);
    variables.error =
      "Scryfall is unavailable right now. Try again in a moment.";
    return res.status(503).render("collection", variables);
  }

  res.render("collection", variables);
});

router.post("/add", async (req, res) => {
  const { cardUUID = "" } = req.body || {};
  const variables = {
    searchPage: true,
    query: "",
    cards: [],
    error: "Choose a card from the search results.",
  };
  if (typeof cardUUID !== "string" || !cardUUIDPattern.test(cardUUID)) {
    return res.status(400).render("collection", variables);
  }

  let card;
  try {
    card = await fetchCardData("/cards/" + cardUUID);
  } catch (err) {
    console.error("Scryfall card lookup failed:", err.message);
    variables.error =
      "Scryfall is unavailable right now. Try again in a moment.";
    return res.status(503).render("collection", variables);
  }
  if (!card) {
    return res.status(404).render("collection", variables);
  }

  const savedCard = cardDetails(card);
  const alreadySaved = req.user.savedCards.some(
    (entry) => entry.cardUUID === savedCard.cardUUID,
  );
  if (alreadySaved) {
    return res.redirect("/collection/binder?notice=already-saved");
  }
  // ttps://mongoosejs.com/docs/subdocs.html
  req.user.savedCards.push(savedCard);
  await req.user.save();
  res.redirect("/collection/binder?notice=added");
});

router.get("/binder", (req, res) => {
  let notice = "";
  if (req.query.notice === "added") notice = "Card added to your binder.";
  if (req.query.notice === "already-saved")
    notice = "That card is already in your binder.";
  const variables = {
    searchPage: false,
    cards: req.user.savedCards.filter((card) => card.cardUUID).reverse(),
    notice,
  };
  res.render("collection", variables);
});
module.exports = router;
