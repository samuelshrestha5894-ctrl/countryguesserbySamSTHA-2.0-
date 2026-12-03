const countries = [
  ["United States", "us", "Washington, D.C.", "North America"], ["Canada", "ca", "Ottawa", "North America"], ["Mexico", "mx", "Mexico City", "North America"], ["Brazil", "br", "Brasília", "South America"], ["Argentina", "ar", "Buenos Aires", "South America"],
  ["United Kingdom", "gb", "London", "Europe"], ["France", "fr", "Paris", "Europe"], ["Germany", "de", "Berlin", "Europe"], ["Spain", "es", "Madrid", "Europe"], ["Italy", "it", "Rome", "Europe"],
  ["Portugal", "pt", "Lisbon", "Europe"], ["Netherlands", "nl", "Amsterdam", "Europe"], ["Belgium", "be", "Brussels", "Europe"], ["Switzerland", "ch", "Bern", "Europe"], ["Austria", "at", "Vienna", "Europe"],
  ["Sweden", "se", "Stockholm", "Europe"], ["Norway", "no", "Oslo", "Europe"], ["Finland", "fi", "Helsinki", "Europe"], ["Denmark", "dk", "Copenhagen", "Europe"], ["Ireland", "ie", "Dublin", "Europe"],
  ["Poland", "pl", "Warsaw", "Europe"], ["Czechia", "cz", "Prague", "Europe"], ["Greece", "gr", "Athens", "Europe"], ["Ukraine", "ua", "Kyiv", "Europe"], ["Romania", "ro", "Bucharest", "Europe"],
  ["Hungary", "hu", "Budapest", "Europe"], ["Croatia", "hr", "Zagreb", "Europe"], ["Turkey", "tr", "Ankara", "Asia"], ["Russia", "ru", "Moscow", "Europe"], ["Iceland", "is", "Reykjavík", "Europe"],
  ["Japan", "jp", "Tokyo", "Asia"], ["China", "cn", "Beijing", "Asia"], ["South Korea", "kr", "Seoul", "Asia"], ["India", "in", "New Delhi", "Asia"], ["Thailand", "th", "Bangkok", "Asia"],
  ["Vietnam", "vn", "Hanoi", "Asia"], ["Indonesia", "id", "Jakarta", "Asia"], ["Philippines", "ph", "Manila", "Asia"], ["Malaysia", "my", "Kuala Lumpur", "Asia"], ["Singapore", "sg", "Singapore", "Asia"],
  ["Australia", "au", "Canberra", "Oceania"], ["New Zealand", "nz", "Wellington", "Oceania"], ["South Africa", "za", "Pretoria", "Africa"], ["Egypt", "eg", "Cairo", "Africa"], ["Morocco", "ma", "Rabat", "Africa"],
  ["Nigeria", "ng", "Abuja", "Africa"], ["Kenya", "ke", "Nairobi", "Africa"], ["Ghana", "gh", "Accra", "Africa"], ["Ethiopia", "et", "Addis Ababa", "Africa"], ["Tanzania", "tz", "Dodoma", "Africa"]
];

const countryFacts = [
  "Canada has the longest coastline of any country in the world.",
  "Australia is the only country that covers an entire continent.",
  "Japan is made up of more than 6,800 islands.",
  "Nepal is home to Mount Everest, the world's highest peak.",
  "Brazil contains about 60% of the Amazon rainforest.",
  "Egypt's Red Sea Riviera is known for exceptionally clear waters.",
  "Finland has roughly 188,000 lakes.",
  "The Netherlands means 'low lands' and is largely below sea level.",
  "Iceland gets most of its electricity from renewable geothermal and hydroelectric sources.",
  "South Africa has 11 official languages.",
  "New Zealand was the first self-governing country to give women the vote, in 1893.",
  "Morocco is the westernmost country of the Maghreb.",
  "Indonesia is the world's largest archipelagic country.",
  "Switzerland has four national languages: German, French, Italian, and Romansh.",
  "The Philippines is an archipelago of more than 7,600 islands.",
  "Portugal is one of the world's oldest continuous nation states.",
  "Mexico is home to the world's largest pyramid by volume, the Great Pyramid of Cholula.",
  "Norway has an extensive coastline with more than a thousand fjords.",
  "Singapore is one of the world's smallest sovereign countries.",
  "Ghana was the first sub-Saharan African country to gain independence after the colonial era."
];

let selectedCount = 20;
let selectedMode = "flag";
let roundCountries = [];
let currentIndex = 0;
let score = 0;
let streak = 0;
let answered = false;
let countryGeojson = null;
let selectedContinent = "World";
let selectedTheme = "light";
let activeRoundSize = 20;

const setupScreen = document.querySelector("#setupScreen");
const gameScreen = document.querySelector("#gameScreen");
const resultScreen = document.querySelector("#resultScreen");
const scoreEl = document.querySelector("#score");
const streakEl = document.querySelector("#streak");
const challengeImage = document.querySelector("#challengeImage");
const mapImage = document.querySelector("#mapImage");
const mapGroup = document.querySelector("#mapGroup");
const answersEl = document.querySelector("#answers");
const feedbackEl = document.querySelector("#feedback");
const nextButton = document.querySelector("#nextButton");
const progressLabel = document.querySelector("#progressLabel");
const progressBar = document.querySelector("#progressBar");
const capitalPrompt = document.querySelector("#capitalPrompt");
const capitalCountry = document.querySelector("#capitalCountry");

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function showScreen(screen) {
  setupScreen.classList.add("hidden");
  gameScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  screen.classList.remove("hidden");
}

function updateStats() {
  scoreEl.textContent = score;
  streakEl.textContent = streak;
}

function startGame() {
  const pool = selectedContinent === "World"
    ? countries
    : countries.filter(([, , , continent]) => continent === selectedContinent);
  const roundSize = Math.min(selectedCount, pool.length);
  roundCountries = shuffle(pool).slice(0, roundSize);
  activeRoundSize = roundSize;
  if (roundSize === 0) {
    roundCountries = shuffle(countries).slice(0, selectedCount);
    activeRoundSize = selectedCount;
  }
  currentIndex = 0;
  score = 0;
  streak = 0;
  updateStats();
  showScreen(gameScreen);
  renderQuestion();
}

async function loadCountryGeojson() {
  if (countryGeojson) return countryGeojson;
  const response = await fetch("https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson");
  if (!response.ok) throw new Error("Could not load country maps");
  countryGeojson = await response.json();
  return countryGeojson;
}

async function renderCountryMap(code) {
  try {
    const geo = await loadCountryGeojson();
    const feature = geo.features.find((item) => item.properties["ISO3166-1-Alpha-2"] === code.toUpperCase());
    mapGroup.innerHTML = "";
    if (!feature) {
      mapGroup.innerHTML = `<text x="500" y="250" text-anchor="middle" fill="#737b8c">Map unavailable</text>`;
      return;
    }

    const polygons = feature.geometry.type === "Polygon"
      ? [feature.geometry.coordinates]
      : feature.geometry.coordinates;

    const coords = polygons.flatMap((polygon) => polygon.flat());
    const xs = coords.map(([lon]) => lon);
    const ys = coords.map(([, lat]) => lat);
    const minLon = Math.min(...xs), maxLon = Math.max(...xs);
    const minLat = Math.min(...ys), maxLat = Math.max(...ys);
    const scale = Math.min(820 / (maxLon - minLon || 1), 370 / (maxLat - minLat || 1));
    const offsetX = (1000 - (maxLon - minLon) * scale) / 2;
    const offsetY = (500 - (maxLat - minLat) * scale) / 2;

    polygons.forEach((polygon) => {
      polygon.forEach((ring) => {
        const points = ring.map(([lon, lat]) =>
          `${((lon - minLon) * scale + offsetX).toFixed(1)},${((maxLat - lat) * scale + offsetY).toFixed(1)}`
        ).join(" ");
        const polygonEl = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
        polygonEl.setAttribute("points", points);
        mapGroup.appendChild(polygonEl);
      });
    });
  } catch (error) {
    mapGroup.innerHTML = `<text x="500" y="250" text-anchor="middle" fill="#737b8c">Map unavailable</text>`;
  }
}

function showRandomFact() {
  const fact = countryFacts[Math.floor(Math.random() * countryFacts.length)];
  document.querySelector("#randomFact").textContent = fact;
}

function renderQuestion() {
  answered = false;
  nextButton.classList.add("hidden");
  feedbackEl.className = "feedback hidden";
  feedbackEl.textContent = "";

  const [correctName, code, capital] = roundCountries[currentIndex];
  if (selectedMode === "map") {
    challengeImage.classList.add("hidden");
    capitalPrompt.classList.add("hidden");
    mapImage.classList.remove("hidden");
    mapGroup.innerHTML = "";
    mapImage.setAttribute("aria-label", `Country land silhouette, question ${currentIndex + 1}`);
    renderCountryMap(code);
  } else if (selectedMode === "capital") {
    challengeImage.classList.add("hidden");
    mapImage.classList.add("hidden");
    capitalPrompt.classList.remove("hidden");
    capitalCountry.textContent = correctName;
  } else {
    mapImage.classList.add("hidden");
    capitalPrompt.classList.add("hidden");
    challengeImage.classList.remove("hidden");
    challengeImage.src = `https://flagcdn.com/w640/${code}.png`;
    challengeImage.alt = `Flag of a country, question ${currentIndex + 1}`;
  }

  document.querySelector(".question-label").textContent = selectedMode === "map"
    ? "Which country does this map show?"
    : selectedMode === "capital"
      ? "What is the capital city?"
      : "Which country does this flag belong to?";

  let options;
  let correctAnswer;
  const choicePool = selectedContinent === "World"
    ? countries
    : countries.filter(([, , , continent]) => continent === selectedContinent);
  const distractorPool = choicePool.length >= 4 ? choicePool : countries;
  if (selectedMode === "capital") {
    correctAnswer = capital;
    const distractors = shuffle(distractorPool.filter(([, , city]) => city !== capital)).slice(0, 3).map(([, , city]) => city);
    options = shuffle([correctAnswer, ...distractors]);
  } else {
    correctAnswer = correctName;
    const distractors = shuffle(distractorPool.filter(([name]) => name !== correctName)).slice(0, 3).map(([name]) => name);
    options = shuffle([correctAnswer, ...distractors]);
  }

  answersEl.innerHTML = "";
  options.forEach((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "answer-button";
    button.textContent = option;
    button.addEventListener("click", () => answerQuestion(option, correctAnswer, button));
    answersEl.appendChild(button);
  });

  progressLabel.textContent = `Question ${currentIndex + 1} of ${activeRoundSize}`;
  progressBar.style.width = `${(currentIndex / activeRoundSize) * 100}%`;
}

function answerQuestion(selected, correctName, selectedButton) {
  if (answered) return;
  answered = true;

  const buttons = [...answersEl.querySelectorAll("button")];
  buttons.forEach((button) => {
    button.disabled = true;
    if (button.textContent === correctName) button.classList.add("correct");
  });

  if (selected === correctName) {
    score++;
    streak++;
    feedbackEl.textContent = "Correct!";
    feedbackEl.className = "feedback correct";
  } else {
    streak = 0;
    selectedButton.classList.add("incorrect");
    feedbackEl.textContent = `Not quite — it was ${correctName}.`;
    feedbackEl.className = "feedback incorrect";
  }

  updateStats();
  nextButton.classList.remove("hidden");
  if (currentIndex === activeRoundSize - 1) nextButton.innerHTML = `See results <span aria-hidden="true">→</span>`;
}

function nextQuestion() {
  if (!answered) return;
  currentIndex++;
  if (currentIndex >= activeRoundSize) {
    showResults();
  } else {
    renderQuestion();
  }
}

function showResults() {
  showScreen(resultScreen);
  progressBar.style.width = "100%";
  document.querySelector("#finalScore").textContent = `${score}/${activeRoundSize}`;

  const percent = score / activeRoundSize;
  let title = "Keep exploring!";
  let message = "Every flag you learn makes the world feel a little smaller.";
  if (percent === 1) {
    title = "Perfect round!";
    message = "You identified every flag. Outstanding knowledge!";
  } else if (percent >= .7) {
    title = "Great run!";
    message = "You know your flags. Just a few more and you'll be a master.";
  } else if (percent >= .4) {
    title = "Nice effort!";
    message = "You're building a strong world geography foundation.";
  }
  document.querySelector("#resultTitle").textContent = title;
  document.querySelector("#resultMessage").textContent = message;
}

document.querySelectorAll(".length-option").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".length-option").forEach((option) => {
      option.classList.remove("active");
      option.setAttribute("aria-checked", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-checked", "true");
    selectedCount = Number(button.dataset.count);
  });
});

document.querySelectorAll(".mode-option").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".mode-option").forEach((option) => {
      option.classList.remove("active");
      option.setAttribute("aria-checked", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-checked", "true");
    selectedMode = button.dataset.mode;
  });
});

document.querySelectorAll(".theme-option").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".theme-option").forEach((option) => {
      option.classList.remove("active");
      option.setAttribute("aria-checked", "false");
    });
    button.classList.add("active");
    button.setAttribute("aria-checked", "true");
    selectedTheme = button.dataset.theme;
    document.body.classList.toggle("dark-mode", selectedTheme === "dark");
    localStorage.setItem("flagFinderTheme", selectedTheme);
  });
});

const continentSelect = document.querySelector("#continentSelect");
continentSelect.addEventListener("change", (event) => {
  selectedContinent = event.target.value;
});

const savedTheme = localStorage.getItem("flagFinderTheme") || "light";
const savedThemeButton = document.querySelector(`[data-theme="${savedTheme}"]`);
if (savedThemeButton) savedThemeButton.click();

showRandomFact();
document.querySelector("#startButton").addEventListener("click", startGame);
nextButton.addEventListener("click", nextQuestion);
document.querySelector("#exitButton").addEventListener("click", () => showScreen(setupScreen));
document.querySelector("#playAgainButton").addEventListener("click", startGame);
document.querySelector("#changeLengthButton").addEventListener("click", () => showScreen(setupScreen));
