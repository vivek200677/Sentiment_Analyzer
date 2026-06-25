// State management
let lexicon = {};
let customLexiconOverrides = {};
let sentimentHistory = [];
let speechRecognition = null;
let isRecording = false;

// DOM Elements
const textInput = document.getElementById("text-input");
const charCount = document.getElementById("char-count");
const clearBtn = document.getElementById("clear-btn");
const demoPosBtn = document.getElementById("demo-pos-btn");
const demoNegBtn = document.getElementById("demo-neg-btn");
const demoNeuBtn = document.getElementById("demo-neu-btn");
const recordBtn = document.getElementById("record-btn");

const gaugeProgress = document.getElementById("gauge-progress");
const gaugeValue = document.getElementById("gauge-value");
const verdictBadge = document.getElementById("verdict-badge");
const emojiAvatar = document.getElementById("emoji-avatar");
const svgMouth = document.getElementById("svg-mouth");
const svgLeftEye = document.getElementById("svg-left-eye");
const svgRightEye = document.getElementById("svg-right-eye");

const highlightBox = document.getElementById("highlight-box");
const toneImprover = document.getElementById("tone-improver");

const dictSearch = document.getElementById("dict-search");
const dictList = document.getElementById("dict-list");
const dictForm = document.getElementById("dict-form");
const dictWordInput = document.getElementById("dict-word");
const dictScoreSelect = document.getElementById("dict-score");
const resetDictBtn = document.getElementById("reset-dict-btn");

const historyList = document.getElementById("history-list");
const clearHistoryBtn = document.getElementById("clear-history-btn");

const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const batchResultsContainer = document.getElementById("batch-results-container");
const batchResultsBody = document.getElementById("batch-results-body");
const downloadBatchBtn = document.getElementById("download-batch-btn");
const batchTotal = document.getElementById("batch-total");
const batchPosPct = document.getElementById("batch-pos-pct");
const batchNegPct = document.getElementById("batch-neg-pct");
const batchNeuPct = document.getElementById("batch-neu-pct");

// Emotion Fill Elements
const emotionJoyFill = document.getElementById("emotion-joy-fill");
const emotionJoyVal = document.getElementById("emotion-joy-val");
const emotionSadnessFill = document.getElementById("emotion-sadness-fill");
const emotionSadnessVal = document.getElementById("emotion-sadness-val");
const emotionAngerFill = document.getElementById("emotion-anger-fill");
const emotionAngerVal = document.getElementById("emotion-anger-val");
const emotionFearFill = document.getElementById("emotion-fear-fill");
const emotionFearVal = document.getElementById("emotion-fear-val");
const emotionSurpriseFill = document.getElementById("emotion-surprise-fill");
const emotionSurpriseVal = document.getElementById("emotion-surprise-val");

// Setup & Initialize
document.addEventListener("DOMContentLoaded", () => {
  initLexicon();
  initHistory();
  initSpeechRecognition();
  initEventListeners();
  
  // Initial Analysis
  analyzeText("");
});

// Initialize Lexicon with local overrides
function initLexicon() {
  const storedOverrides = localStorage.getItem("sentiment_lexicon_overrides");
  if (storedOverrides) {
    try {
      customLexiconOverrides = JSON.parse(storedOverrides);
    } catch (e) {
      console.error("Failed to parse custom lexicon overrides", e);
      customLexiconOverrides = {};
    }
  }
  
  // Re-build active lexicon
  lexicon = { ...window.DEFAULT_LEXICON, ...customLexiconOverrides };
  renderLexiconList();
}

// Render word dictionary manager list
function renderLexiconList(filterQuery = "") {
  dictList.innerHTML = "";
  
  const query = filterQuery.toLowerCase().trim();
  const sortedWords = Object.keys(lexicon).sort();
  
  let count = 0;
  sortedWords.forEach(word => {
    if (query && !word.includes(query)) return;
    
    // Limit UI items rendering for performance, but show matches
    if (count > 100) return;
    
    const score = lexicon[word];
    const item = document.createElement("div");
    item.className = "lexicon-item";
    
    const isCustom = customLexiconOverrides.hasOwnProperty(word);
    const scoreClass = score > 0 ? "badge-pos" : score < 0 ? "badge-neg" : "badge-neu";
    
    item.innerHTML = `
      <span class="lexicon-item-word">${escapeHtml(word)} ${isCustom ? '<span style="color:var(--accent-secondary); font-size:0.7rem;">(Custom)</span>' : ''}</span>
      <div class="lexicon-item-meta">
        <span class="lexicon-badge ${scoreClass}">${score > 0 ? '+' : ''}${score}</span>
        <button class="btn-lex-delete" data-word="${escapeHtml(word)}" title="Delete mapping">
          <i data-lucide="trash-2" style="width:14px; height:14px;"></i>
        </button>
      </div>
    `;
    
    dictList.appendChild(item);
    count++;
  });
  
  if (count === 0) {
    dictList.innerHTML = `<div style="text-align:center; padding:1.5rem; color:var(--text-muted); font-size:0.9rem;">No words match your search</div>`;
  }
  
  // Initialize dynamic icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ attrs: { class: 'lucide' } });
  }
  
  // Attach delete events
  dictList.querySelectorAll(".btn-lex-delete").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const targetWord = btn.getAttribute("data-word");
      deleteLexiconWord(targetWord);
    });
  });
}

// Add/Update Lexicon entry
function saveLexiconWord(word, score) {
  word = word.toLowerCase().trim();
  if (!word) return;
  
  customLexiconOverrides[word] = score;
  localStorage.setItem("sentiment_lexicon_overrides", JSON.stringify(customLexiconOverrides));
  
  initLexicon();
  analyzeText(textInput.value);
}

// Delete word from custom lexicon override
function deleteLexiconWord(word) {
  if (customLexiconOverrides.hasOwnProperty(word)) {
    delete customLexiconOverrides[word];
    localStorage.setItem("sentiment_lexicon_overrides", JSON.stringify(customLexiconOverrides));
  } else {
    // If it's a default word, we override it to 0 (neutralize it)
    customLexiconOverrides[word] = 0;
    localStorage.setItem("sentiment_lexicon_overrides", JSON.stringify(customLexiconOverrides));
  }
  
  initLexicon();
  analyzeText(textInput.value);
}

// Reset lexicon to factory defaults
function resetLexicon() {
  customLexiconOverrides = {};
  localStorage.removeItem("sentiment_lexicon_overrides");
  initLexicon();
  analyzeText(textInput.value);
}

// History Initialization
function initHistory() {
  const storedHistory = localStorage.getItem("sentiment_history");
  if (storedHistory) {
    try {
      sentimentHistory = JSON.parse(storedHistory);
    } catch (e) {
      console.error("Failed to parse history", e);
      sentimentHistory = [];
    }
  }
  renderHistory();
}

// Save text check to history
function saveToHistory(text, score, verdict) {
  if (!text.trim()) return;
  
  // Deduplicate: remove if text already exists so we slide it to the top
  sentimentHistory = sentimentHistory.filter(item => item.text !== text);
  
  const newItem = {
    text: text,
    score: score,
    verdict: verdict,
    timestamp: new Date().toISOString()
  };
  
  sentimentHistory.unshift(newItem);
  
  // Cap history at 15 items
  if (sentimentHistory.length > 15) {
    sentimentHistory.pop();
  }
  
  localStorage.setItem("sentiment_history", JSON.stringify(sentimentHistory));
  renderHistory();
}

// Render recent logs panel
function renderHistory() {
  historyList.innerHTML = "";
  
  if (sentimentHistory.length === 0) {
    historyList.innerHTML = `<div style="text-align:center; padding:2rem; color:var(--text-muted); font-size:0.9rem;">No analysis history yet</div>`;
    return;
  }
  
  sentimentHistory.forEach((item, index) => {
    const card = document.createElement("div");
    card.className = "history-item";
    
    const formattedScore = (item.score >= 0 ? '+' : '') + item.score.toFixed(2);
    const scoreClass = item.score > 0.05 ? "badge-pos" : item.score < -0.05 ? "badge-neg" : "badge-neu";
    const timeString = formatRelativeTime(new Date(item.timestamp));
    
    card.innerHTML = `
      <div class="history-header">
        <span class="history-score-tag ${scoreClass}">${formattedScore} ${item.verdict.toUpperCase()}</span>
        <span class="history-time">${timeString}</span>
      </div>
      <div class="history-text" title="${escapeHtml(item.text)}">${escapeHtml(item.text)}</div>
      <div class="history-actions">
        <button class="btn-history-icon btn-history-load" data-index="${index}">
          <i data-lucide="rotate-ccw" style="width:12px; height:12px;"></i> Re-run
        </button>
        <button class="btn-history-icon btn-history-delete" data-index="${index}">
          <i data-lucide="trash" style="width:12px; height:12px;"></i> Delete
        </button>
      </div>
    `;
    
    historyList.appendChild(card);
  });
  
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ attrs: { class: 'lucide' } });
  }
  
  // Attach history loader events
  historyList.querySelectorAll(".btn-history-load").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = btn.getAttribute("data-index");
      textInput.value = sentimentHistory[idx].text;
      analyzeText(sentimentHistory[idx].text);
      textInput.focus();
    });
  });
  
  // Attach history delete events
  historyList.querySelectorAll(".btn-history-delete").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = btn.getAttribute("data-index");
      sentimentHistory.splice(idx, 1);
      localStorage.setItem("sentiment_history", JSON.stringify(sentimentHistory));
      renderHistory();
    });
  });
}

// Tone Suggestion Engine
const SUGGESTION_PATTERNS = [
  {
    keywords: ["sucks", "garbage", "trash", "bad", "horrible", "terrible", "useless"],
    suggestion: "The service is not up to standard and requires some improvements.",
    displayTitle: "Professional/Constructive Tone"
  },
  {
    keywords: ["hate", "dislike", "annoy", "angry", "furious"],
    suggestion: "I am dissatisfied with this experience and would appreciate finding an alternative solution.",
    displayTitle: "Calm & Professional Tone"
  },
  {
    keywords: ["broke", "crash", "buggy", "slow", "laggy", "fail"],
    suggestion: "The system is currently experiencing performance issues which require immediate technical support.",
    displayTitle: "Technical Issue Report"
  },
  {
    keywords: ["ugly", "stupid", "idiot", "dumb"],
    suggestion: "This element lacks refinement and could be designed more effectively.",
    displayTitle: "Polite Criticism Tone"
  }
];

function generateToneSuggestions(text, score) {
  if (score >= -0.05 || !text.trim()) {
    toneImprover.style.display = "none";
    return;
  }
  
  const lowerText = text.toLowerCase();
  let matchedSuggestion = null;
  
  // Try to find a specific pattern match
  for (const pattern of SUGGESTION_PATTERNS) {
    const hasWord = pattern.keywords.some(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, "i");
      return regex.test(lowerText);
    });
    
    if (hasWord) {
      matchedSuggestion = pattern;
      break;
    }
  }
  
  // Fallback default generic positive rewrite
  if (!matchedSuggestion) {
    matchedSuggestion = {
      displayTitle: "Constructive Rephrase Suggestion",
      suggestion: "While there are some challenges with this, I hope we can make necessary adjustments."
    };
  }
  
  toneImprover.innerHTML = `
    <div class="suggest-rewrite-box">
      <div class="suggest-rewrite-header">
        <i data-lucide="sparkles" style="width:16px; height:16px;"></i>
        <span>${matchedSuggestion.displayTitle}</span>
      </div>
      <div class="suggest-text">"${escapeHtml(matchedSuggestion.suggestion)}"</div>
      <button class="btn-rewrite-apply" id="btn-rewrite-apply">
        <i data-lucide="corner-down-left" style="width:12px; height:12px;"></i> Apply suggested rephrase
      </button>
    </div>
  `;
  toneImprover.style.display = "block";
  
  if (typeof lucide !== 'undefined') {
    lucide.createIcons({ attrs: { class: 'lucide' } });
  }
  
  document.getElementById("btn-rewrite-apply").addEventListener("click", () => {
    textInput.value = matchedSuggestion.suggestion;
    analyzeText(matchedSuggestion.suggestion);
  });
}

// Core Sentiment Analysis Engine
function runSentimentAnalysis(text) {
  if (!text || !text.trim()) {
    return {
      score: 0.0,
      verdict: "neutral",
      tokens: [],
      emotions: { joy: 0, sadness: 0, anger: 0, fear: 0, surprise: 0 }
    };
  }
  
  // Tokenize using simple word boundaries while extracting emojis
  const cleanText = text.toLowerCase();
  
  // Regex to match words, negation contractions, and general emojis
  const tokensRegex = /[a-zA-Z0-9']+|[\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF]/g;
  const rawTokens = text.match(tokensRegex) || [];
  
  let scoreTotal = 0.0;
  let wordWeightCount = 0;
  
  let negationActive = false;
  let activeIntensifier = 1.0;
  
  const tokensOutput = [];
  
  // Emotion trackers (simple frequency weights)
  const emotionScores = { joy: 0, sadness: 0, anger: 0, fear: 0, surprise: 0 };
  
  for (let i = 0; i < rawTokens.length; i++) {
    const rawWord = rawTokens[i];
    const word = rawWord.toLowerCase();
    
    let isSentimentWord = false;
    let isNegation = window.NEGATIONS.has(word);
    let isIntensifier = window.INTENSIFIERS.hasOwnProperty(word);
    let tokenScore = 0.0;
    let role = null;
    let tooltipScoreStr = "0";
    
    // 1. Emoji Direct Check
    if (window.EMOJI_SENTIMENT.hasOwnProperty(rawWord)) {
      tokenScore = window.EMOJI_SENTIMENT[rawWord];
      isSentimentWord = true;
      role = tokenScore > 0 ? "pos" : "neg";
      tooltipScoreStr = `Emoji: ${tokenScore > 0 ? '+' : ''}${tokenScore}`;
    } 
    // 2. Lexicon Check
    else if (lexicon.hasOwnProperty(word)) {
      let baseValence = lexicon[word];
      tokenScore = baseValence;
      
      let debugModifiers = [];
      
      // Apply intensifier multiplier if active
      if (activeIntensifier !== 1.0) {
        tokenScore *= activeIntensifier;
        debugModifiers.push(`x${activeIntensifier} multiplier`);
      }
      
      // Apply negation flip if active
      if (negationActive) {
        tokenScore *= -1.0; // reverse sign
        debugModifiers.push(`negated`);
      }
      
      isSentimentWord = true;
      role = tokenScore > 0 ? "pos" : tokenScore < 0 ? "neg" : "neu";
      
      const modStr = debugModifiers.length > 0 ? ` (${debugModifiers.join(", ")})` : "";
      tooltipScoreStr = `Score: ${tokenScore > 0 ? '+' : ''}${tokenScore.toFixed(2)}${modStr}`;
      
      // Consume modifiers
      negationActive = false;
      activeIntensifier = 1.0;
    }
    // 3. Modifier tracking (when not a direct sentiment word)
    else if (isNegation) {
      negationActive = true;
      role = "modifier";
      tooltipScoreStr = "Negation (Flips sentiment)";
    } 
    else if (isIntensifier) {
      activeIntensifier = window.INTENSIFIERS[word];
      role = "modifier";
      tooltipScoreStr = `Multiplier: x${activeIntensifier}`;
    }
    
    // Emotion mapping tracking (check if word is mapped inside emotion category)
    Object.keys(window.EMOTION_LEXICON).forEach(emoKey => {
      if (window.EMOTION_LEXICON[emoKey].includes(word)) {
        emotionScores[emoKey] += 1;
      }
    });
    
    if (isSentimentWord) {
      scoreTotal += tokenScore;
      wordWeightCount++;
    }
    
    tokensOutput.push({
      word: rawWord,
      role: role,
      score: tokenScore,
      tooltip: tooltipScoreStr
    });
  }
  
  // Calculate average valence score
  // If there are no sentiment words, overall score is 0
  let averageScore = 0.0;
  if (wordWeightCount > 0) {
    // Normalization: average score divided by 4 (our maximum valence) to get a clean score between -1 and +1
    averageScore = Math.max(-1.0, Math.min(1.0, (scoreTotal / wordWeightCount) / 4.0));
  }
  
  // Sentiment Verdict boundary classification
  let verdict = "neutral";
  if (averageScore > 0.05) {
    verdict = "positive";
  } else if (averageScore < -0.05) {
    verdict = "negative";
  }
  
  // Normalize Emotions percentages
  const totalEmotionMatches = Object.values(emotionScores).reduce((a, b) => a + b, 0);
  const emotionRatios = { joy: 0, sadness: 0, anger: 0, fear: 0, surprise: 0 };
  
  if (totalEmotionMatches > 0) {
    Object.keys(emotionScores).forEach(key => {
      emotionRatios[key] = Math.round((emotionScores[key] / totalEmotionMatches) * 100);
    });
  }
  
  return {
    score: averageScore,
    verdict: verdict,
    tokens: tokensOutput,
    emotions: emotionRatios
  };
}

// Analyze text and update DOM visual elements
function analyzeText(text) {
  const result = runSentimentAnalysis(text);
  
  // 1. Update character count
  charCount.textContent = `${text.length} characters`;
  
  // 2. Score text formatting
  const absoluteScore = result.score;
  const scoreDisplayStr = (absoluteScore >= 0 ? '+' : '') + absoluteScore.toFixed(2);
  gaugeValue.textContent = scoreDisplayStr;
  
  // 3. Verdict badge update
  verdictBadge.className = "verdict-badge";
  if (result.verdict === "positive") {
    verdictBadge.classList.add("badge-pos");
    verdictBadge.textContent = "Positive";
  } else if (result.verdict === "negative") {
    verdictBadge.classList.add("badge-neg");
    verdictBadge.textContent = "Negative";
  } else {
    verdictBadge.classList.add("badge-neu");
    verdictBadge.textContent = "Neutral";
  }
  
  // 4. Update Gauge Dial fill
  // Circumference = 502
  // score maps -1.0 to 1.0. Let's make progress offset reflect the score
  // If score is neutral (0.0): half fill = 251.
  // Positive score goes from 251 down to 0 (clockwise fill).
  // Negative score goes from 251 up to 502 (counterclockwise/depleted fill).
  const pct = (absoluteScore + 1.0) / 2.0; // map to 0..1
  const offset = 502 - (502 * pct);
  gaugeProgress.style.strokeDashoffset = offset;
  
  // Set stroke color matching verdict
  if (result.verdict === "positive") {
    gaugeProgress.style.stroke = "var(--color-pos)";
  } else if (result.verdict === "negative") {
    gaugeProgress.style.stroke = "var(--color-neg)";
  } else {
    gaugeProgress.style.stroke = "var(--color-neu)";
  }
  
  // 5. Morphin' Emoji face update
  updateEmojiAvatar(absoluteScore, result.verdict);
  
  // 6. Highlighted tokens render
  renderHighlightedTokens(result.tokens);
  
  // 7. Render Emotions Progress
  updateEmotionBars(result.emotions);
  
  // 8. Suggest tone rephrasing
  generateToneSuggestions(text, absoluteScore);
}

// Morphs the SVG path properties depending on calculated sentiment
function updateEmojiAvatar(score, verdict) {
  emojiAvatar.className = "emoji-avatar";
  
  if (verdict === "positive") {
    emojiAvatar.classList.add("pos");
    // Draw smile path: Q controls control point. cx=100, cy=100 coordinates
    // Mouth curve: start at 35, 62; control point at 50, 78; end at 65, 62
    svgMouth.setAttribute("d", "M 35 62 Q 50 78 65 62");
    
    // Eyes: open happy slits
    svgLeftEye.setAttribute("d", "M 32 46 C 32 40, 42 40, 42 46");
    svgRightEye.setAttribute("d", "M 58 46 C 58 40, 68 40, 68 46");
    svgLeftEye.setAttribute("fill", "none");
    svgRightEye.setAttribute("fill", "none");
    svgLeftEye.setAttribute("stroke-width", "3");
    svgRightEye.setAttribute("stroke-width", "3");
    svgLeftEye.setAttribute("stroke", "var(--color-pos)");
    svgRightEye.setAttribute("stroke", "var(--color-pos)");
  } else if (verdict === "negative") {
    emojiAvatar.classList.add("neg");
    // Draw frown mouth curve: start at 35, 68; control point at 50, 52; end at 65, 68
    svgMouth.setAttribute("d", "M 35 68 Q 50 52 65 68");
    
    // Eyes: angry/focused lines
    svgLeftEye.setAttribute("d", "M 32 46 L 42 43");
    svgRightEye.setAttribute("d", "M 68 46 L 58 43");
    svgLeftEye.setAttribute("fill", "none");
    svgRightEye.setAttribute("fill", "none");
    svgLeftEye.setAttribute("stroke-width", "3.5");
    svgRightEye.setAttribute("stroke-width", "3.5");
    svgLeftEye.setAttribute("stroke", "var(--color-neg)");
    svgRightEye.setAttribute("stroke", "var(--color-neg)");
  } else {
    emojiAvatar.classList.add("neu");
    // Draw neutral mouth straight line: 35, 65 to 65, 65
    svgMouth.setAttribute("d", "M 35 65 L 65 65");
    
    // Eyes: simple dots
    svgLeftEye.setAttribute("d", "M 37 45 A 3 3 0 1 1 37 44.9");
    svgRightEye.setAttribute("d", "M 63 45 A 3 3 0 1 1 63 44.9");
    svgLeftEye.setAttribute("fill", "var(--color-neu)");
    svgRightEye.setAttribute("fill", "var(--color-neu)");
    svgLeftEye.setAttribute("stroke-width", "0");
    svgRightEye.setAttribute("stroke-width", "0");
  }
}

// Renders the analyzed tokens in separate colored boxes with tooltip values
function renderHighlightedTokens(tokens) {
  highlightBox.innerHTML = "";
  
  tokens.forEach(token => {
    const span = document.createElement("span");
    span.textContent = token.word;
    
    if (token.role === "pos") {
      span.className = "token token-pos";
    } else if (token.role === "neg") {
      span.className = "token token-neg";
    } else if (token.role === "neu") {
      span.className = "token token-neu";
    } else if (token.role === "modifier") {
      span.className = "token token-modifier";
    } else {
      span.className = "token";
    }
    
    span.setAttribute("data-score", token.tooltip);
    highlightBox.appendChild(span);
  });
}

// Update the visual width of emotion breakdown meters
function updateEmotionBars(emotions) {
  emotionJoyFill.style.width = `${emotions.joy}%`;
  emotionJoyVal.textContent = `${emotions.joy}%`;
  
  emotionSadnessFill.style.width = `${emotions.sadness}%`;
  emotionSadnessVal.textContent = `${emotions.sadness}%`;
  
  emotionAngerFill.style.width = `${emotions.anger}%`;
  emotionAngerVal.textContent = `${emotions.anger}%`;
  
  emotionFearFill.style.width = `${emotions.fear}%`;
  emotionFearVal.textContent = `${emotions.fear}%`;
  
  emotionSurpriseFill.style.width = `${emotions.surprise}%`;
  emotionSurpriseVal.textContent = `${emotions.surprise}%`;
}

// Initialize Web Speech API for voice recordings
function initSpeechRecognition() {
  const SpeechClass = window.SpeechRecognition || window.webkitSpeechRecognition;
  
  if (!SpeechClass) {
    recordBtn.style.display = "none"; // Hide if not supported in user browser
    console.log("Speech recognition not supported in this browser.");
    return;
  }
  
  speechRecognition = new SpeechClass();
  speechRecognition.continuous = false;
  speechRecognition.interimResults = false;
  speechRecognition.lang = "en-US";
  
  speechRecognition.onstart = () => {
    isRecording = true;
    recordBtn.classList.add("btn-pulse-active");
    recordBtn.innerHTML = `<i data-lucide="mic-off"></i> Listening...`;
    if (typeof lucide !== 'undefined') lucide.createIcons({ attrs: { class: 'lucide' } });
  };
  
  speechRecognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    const separator = textInput.value.trim() ? " " : "";
    textInput.value = textInput.value + separator + transcript;
    analyzeText(textInput.value);
  };
  
  speechRecognition.onerror = (e) => {
    console.error("Speech Recognition Error", e);
    stopRecording();
  };
  
  speechRecognition.onend = () => {
    stopRecording();
  };
}

function stopRecording() {
  isRecording = false;
  recordBtn.classList.remove("btn-pulse-active");
  recordBtn.innerHTML = `<i data-lucide="mic"></i> Speech-to-Text`;
  if (typeof lucide !== 'undefined') lucide.createIcons({ attrs: { class: 'lucide' } });
}

// Bind Event Listeners
function initEventListeners() {
  // Input triggers
  textInput.addEventListener("input", (e) => {
    analyzeText(e.target.value);
  });
  
  // Save to history on blur (if changed) or when clicking a save button
  textInput.addEventListener("blur", () => {
    const val = textInput.value;
    if (val.trim()) {
      const res = runSentimentAnalysis(val);
      saveToHistory(val, res.score, res.verdict);
    }
  });
  
  clearBtn.addEventListener("click", () => {
    textInput.value = "";
    analyzeText("");
    textInput.focus();
  });
  
  // Demos
  demoPosBtn.addEventListener("click", () => {
    textInput.value = "Oh wow! This is absolutely amazing. I love the smooth user interface and the incredibly beautiful responsive layout! Satisfied customer! 😊🚀";
    analyzeText(textInput.value);
    const res = runSentimentAnalysis(textInput.value);
    saveToHistory(textInput.value, res.score, res.verdict);
  });
  
  demoNegBtn.addEventListener("click", () => {
    textInput.value = "This product is complete garbage. It crashed twice, runs terribly slow, and customer support was very unhelpful. Never buying again! 😡👎";
    analyzeText(textInput.value);
    const res = runSentimentAnalysis(textInput.value);
    saveToHistory(textInput.value, res.score, res.verdict);
  });
  
  demoNeuBtn.addEventListener("click", () => {
    textInput.value = "The shipment arrived on Wednesday. It contains a standard package inside the box. I will check it later today.";
    analyzeText(textInput.value);
    const res = runSentimentAnalysis(textInput.value);
    saveToHistory(textInput.value, res.score, res.verdict);
  });
  
  // Speech record
  recordBtn.addEventListener("click", () => {
    if (!speechRecognition) return;
    
    if (isRecording) {
      speechRecognition.stop();
    } else {
      speechRecognition.start();
    }
  });
  
  // Dictionary Filter Search
  dictSearch.addEventListener("input", (e) => {
    renderLexiconList(e.target.value);
  });
  
  // Dictionary Form Submit
  dictForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const word = dictWordInput.value.trim().toLowerCase();
    const score = parseInt(dictScoreSelect.value, 10);
    
    if (word) {
      saveLexiconWord(word, score);
      dictWordInput.value = "";
      dictScoreSelect.value = "2";
      dictSearch.value = "";
      renderLexiconList();
    }
  });
  
  // Reset lexicon
  resetDictBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to reset all dictionary customizations to defaults?")) {
      resetLexicon();
      dictSearch.value = "";
    }
  });
  
  // Clear history
  clearHistoryBtn.addEventListener("click", () => {
    if (confirm("Are you sure you want to clear analysis history logs?")) {
      sentimentHistory = [];
      localStorage.removeItem("sentiment_history");
      renderHistory();
    }
  });
  
  // Drag Drop batch file list
  dropZone.addEventListener("click", () => {
    fileInput.click();
  });
  
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) handleBatchFile(file);
  });
  
  dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropZone.classList.add("dragover");
  });
  
  dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("dragover");
  });
  
  dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropZone.classList.remove("dragover");
    const file = e.dataTransfer.files[0];
    if (file) handleBatchFile(file);
  });
}

// Handles parsing and analysis of drag-dropped text or CSV bulk files
function handleBatchFile(file) {
  const reader = new FileReader();
  const fileType = file.name.split('.').pop().toLowerCase();
  
  reader.onload = (e) => {
    const content = e.target.result;
    let records = [];
    
    if (fileType === "csv") {
      records = parseCsv(content);
    } else {
      // Split plain text by linebreaks
      records = content.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
    }
    
    if (records.length === 0) {
      alert("No valid records found in the uploaded file.");
      return;
    }
    
    // Process records
    const batchResults = [];
    let posCount = 0;
    let negCount = 0;
    let neuCount = 0;
    
    records.forEach((textLine, i) => {
      const res = runSentimentAnalysis(textLine);
      if (res.verdict === "positive") posCount++;
      else if (res.verdict === "negative") negCount++;
      else neuCount++;
      
      batchResults.push({
        id: i + 1,
        text: textLine,
        score: res.score,
        verdict: res.verdict
      });
    });
    
    // Render Batch metrics
    batchTotal.textContent = batchResults.length;
    batchPosPct.textContent = `${Math.round((posCount / batchResults.length) * 100)}%`;
    batchNegPct.textContent = `${Math.round((negCount / batchResults.length) * 100)}%`;
    batchNeuPct.textContent = `${Math.round((neuCount / batchResults.length) * 100)}%`;
    
    // Render Results table body
    batchResultsBody.innerHTML = "";
    batchResults.forEach(item => {
      const row = document.createElement("tr");
      const scoreClass = item.score > 0.05 ? "badge-pos" : item.score < -0.05 ? "badge-neg" : "badge-neu";
      
      row.innerHTML = `
        <td style="font-weight:700;">#${item.id}</td>
        <td><div class="snippet-text" title="${escapeHtml(item.text)}">${escapeHtml(item.text)}</div></td>
        <td><span class="history-score-tag ${scoreClass}">${item.verdict.toUpperCase()}</span></td>
        <td style="font-weight:600;">${(item.score >= 0 ? '+' : '') + item.score.toFixed(2)}</td>
      `;
      batchResultsBody.appendChild(row);
    });
    
    batchResultsContainer.style.display = "flex";
    
    // Setup Export download CSV button handler
    downloadBatchBtn.onclick = () => {
      exportBatchToCsv(batchResults);
    };
  };
  
  reader.readAsText(file);
}

// Parses simple CSV text format
function parseCsv(csvText) {
  const lines = csvText.split(/\r?\n/);
  if (lines.length === 0) return [];
  
  // Find which column contains message/text data by scanning header row
  const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, '').toLowerCase());
  let targetColIdx = 0; // fallback to first column
  
  const matches = ["text", "message", "content", "review", "tweet", "comment"];
  for (let idx = 0; idx < headers.length; idx++) {
    if (matches.some(m => headers[idx].includes(m))) {
      targetColIdx = idx;
      break;
    }
  }
  
  const parsedData = [];
  // Skip header line
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    // Quick parse CSV columns handles simple strings (doesn't fully comply to nested double quotes containing commas, but works for basic sheets)
    const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(col => col.trim().replace(/^["']|["']$/g, ''));
    if (columns[targetColIdx]) {
      parsedData.push(columns[targetColIdx]);
    }
  }
  return parsedData;
}

// Exports Batch results table to downloadable CSV file format
function exportBatchToCsv(batchResults) {
  let csvContent = "data:text/csv;charset=utf-8,";
  csvContent += "ID,Analyzed Text,Verdict,Valence Score\r\n";
  
  batchResults.forEach(item => {
    // Escape double quotes inside columns
    const cleanText = item.text.replace(/"/g, '""');
    csvContent += `${item.id},"${cleanText}",${item.verdict.toUpperCase()},${item.score.toFixed(4)}\r\n`;
  });
  
  const encodedUri = encodeURI(csvContent);
  const tempLink = document.createElement("a");
  tempLink.setAttribute("href", encodedUri);
  tempLink.setAttribute("download", `sentiment_batch_analysis_${Date.now()}.csv`);
  document.body.appendChild(tempLink);
  tempLink.click();
  document.body.removeChild(tempLink);
}

// Utility Helpers
function escapeHtml(str) {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatRelativeTime(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  
  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  
  const hours = Math.floor(diffMin / 60);
  if (hours < 24) return `${hours}h ago`;
  
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
