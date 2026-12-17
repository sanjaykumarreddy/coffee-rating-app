const listElement = document.querySelector("#coffee-list");

async function loadItems() {
  const response = await fetch("/items", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Could not load coffees");
  }
  const items = await response.json();
  renderItems(items);
}

function renderItems(items) {
  listElement.replaceChildren();

  items.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = `coffee-card${index === 0 ? " leader" : ""}`;

    const rank = document.createElement("div");
    rank.className = "rank";
    rank.textContent = String(index + 1).padStart(2, "0");

    const details = document.createElement("div");
    const name = document.createElement("h3");
    name.className = "coffee-name";
    name.textContent = item.name;
    const description = document.createElement("p");
    description.className = "coffee-description";
    description.textContent = item.description;
    details.append(name, description);

    const count = document.createElement("div");
    count.className = "vote-count";
    const strong = document.createElement("strong");
    strong.textContent = item.votes;
    const label = document.createElement("span");
    label.textContent = item.votes === 1 ? "vote" : "votes";
    count.append(strong, label);

    const button = document.createElement("button");
    button.className = "vote-button";
    button.type = "button";
    button.textContent = "Vote";
    button.setAttribute("aria-label", `Vote for ${item.name}`);
    button.addEventListener("click", () => vote(item.id, button));

    card.append(rank, details, count, button);
    listElement.append(card);
  });
}

async function vote(id, button) {
  button.disabled = true;

  try {
    const response = await fetch(`/items/${id}/vote`, {
      method: "POST",
      headers: { "Accept": "application/json" }
    });
    if (!response.ok) {
      throw new Error("Vote could not be saved");
    }
    await loadItems();
  } catch (error) {
    button.disabled = false;
    window.alert(error.message);
  }
}

loadItems().catch(() => {
  listElement.innerHTML =
    '<div class="loading">The tasting table could not be loaded. Please refresh.</div>';
});
