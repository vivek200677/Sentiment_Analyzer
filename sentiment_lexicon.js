// default sentiment lexicon with valence ratings (-4 to +4)
const DEFAULT_LEXICON = {
  // Positive words
  "love": 4, "loves": 4, "loving": 4, "loved": 4, "lovely": 3, "lover": 3,
  "like": 2, "likes": 2, "liked": 2, "liking": 2,
  "good": 2, "better": 3, "best": 4, "great": 3, "greatest": 4,
  "excellent": 4, "awesome": 4, "amazing": 4, "wonderful": 4, "fantastic": 4,
  "fabulous": 4, "superb": 4, "perfect": 4, "perfectly": 4, "perfection": 4,
  "happy": 3, "happiness": 4, "happily": 3, "joy": 4, "joyful": 4, "glad": 2,
  "excited": 3, "exciting": 3, "excitement": 3, "thrilled": 4,
  "nice": 2, "nicely": 2, "cool": 2, "fine": 1, "okay": 1, "ok": 1,
  "beautiful": 3, "beautifully": 3, "pretty": 2, "handsome": 3,
  "smart": 2, "clever": 2, "brilliant": 4, "genius": 4, "wise": 2,
  "safe": 2, "safely": 2, "safety": 2, "secure": 2,
  "recommend": 2, "recommended": 2, "recommends": 2, "satisfied": 3, "satisfactory": 2,
  "easy": 2, "easily": 2, "simple": 1, "simply": 1,
  "helpful": 2, "helpfully": 2, "useful": 2, "valuable": 3, "value": 2,
  "fun": 3, "funny": 2, "enjoy": 3, "enjoyed": 3, "enjoying": 3, "pleasant": 3,
  "winner": 3, "win": 3, "winning": 3, "won": 3, "victory": 4,
  "yes": 1, "agree": 2, "agreed": 2, "absolutely": 2, "definitely": 2,
  "thanks": 2, "thank": 2, "thankful": 3, "appreciate": 2, "appreciated": 3,
  "kind": 2, "kindness": 3, "sweet": 2, "friendly": 2, "friend": 2, "friends": 2,
  "proud": 3, "glory": 3, "honest": 2, "trust": 2, "trusted": 3,
  
  // Negative words
  "bad": -2, "worse": -3, "worst": -4, "hate": -3, "hates": -3, "hated": -3, "hating": -3,
  "sad": -2, "sadly": -2, "sadness": -3, "cry": -2, "crying": -2, "cried": -2,
  "angry": -3, "angrily": -3, "anger": -3, "mad": -2, "furious": -4, "rage": -4,
  "annoy": -2, "annoyed": -2, "annoying": -2, "annoys": -2, "nuisance": -3,
  "irritate": -2, "irritated": -2, "irritating": -2, "frustrated": -3, "frustration": -3,
  "terrible": -3, "terribly": -3, "horrible": -3, "horribly": -3, "awful": -3, "awfully": -3,
  "disappoint": -2, "disappointed": -3, "disappointing": -3, "disappointment": -3,
  "garbage": -3, "trash": -3, "rubbish": -2, "waste": -2, "wasted": -2, "useless": -3,
  "suck": -3, "sucks": -3, "sucked": -3, "sucking": -3, "lame": -2,
  "fail": -2, "failed": -2, "failing": -2, "failure": -3, "losses": -2, "loss": -2, "lose": -2, "lost": -2,
  "stupid": -3, "idiot": -4, "fool": -2, "dumb": -2, "crazy": -1, "insane": -1,
  "no": -1, "never": -2, "none": -1, "nothing": -1, "not": -1, // basic negatives (score fallback if analyzed on their own)
  "poor": -2, "poorly": -2, "cheap": -1, "broke": -2,
  "scared": -2, "afraid": -2, "fear": -2, "fearful": -3, "panic": -3, "anxious": -2, "anxiety": -3,
  "threat": -3, "threaten": -3, "dangerous": -3, "danger": -2, "risk": -2, "risky": -2,
  "pain": -2, "painful": -3, "hurt": -2, "hurting": -2, "broken": -2, "damage": -2, "damaged": -2,
  "slow": -2, "lag": -2, "laggy": -2, "bug": -2, "bugs": -2, "buggy": -2, "crash": -3, "crashed": -3,
  "error": -2, "fault": -2, "wrong": -2, "incorrect": -2, "fail": -2,
  "hate": -3, "dislike": -2, "disliked": -2, "disliking": -2, "shame": -2, "guilt": -2, "guilty": -2,
  "boring": -2, "bored": -2, "dull": -1, "tiresome": -2,
  "scam": -4, "fake": -3, "fraud": -4, "cheat": -3, "liar": -4, "lie": -2, "lies": -2,
  "ugly": -2, "nasty": -3, "filthy": -3, "dirty": -2, "smelly": -2, "sick": -2,
  "difficult": -2, "hard": -1, "trouble": -2, "problem": -2, "problems": -2, "issue": -1, "issues": -2,
  "death": -4, "dead": -3, "die": -3, "dying": -3, "kill": -3, "killed": -3, "killing": -3,
  "grief": -3, "sorrow": -3, "lonely": -3, "loneliness": -3, "alone": -1,
  "cancel": -1, "cancelled": -1, "reject": -2, "rejected": -2, "rejection": -2, "deny": -2, "denied": -2
};

// Words that reverse/flip the polarity of subsequent sentiment words
const NEGATIONS = new Set([
  "not", "no", "never", "neither", "nor", "none", "nobody", "nowhere", "nothing",
  "don't", "dont", "doesn't", "doesnt", "didn't", "didnt", "can't", "cant",
  "couldn't", "couldnt", "won't", "wont", "wouldn't", "wouldnt", "shouldn't", "shouldnt",
  "isn't", "isnt", "aren't", "arent", "wasn't", "wasnt", "weren't", "werent",
  "haven't", "havent", "hasn't", "hasnt", "hadn't", "hadnt", "ain't", "aint",
  "hardly", "scarcely", "barely", "without", "lack", "lacking", "stop", "prevent", "avoid"
]);

// Words that amplify or reduce the intensity of subsequent sentiment words
const INTENSIFIERS = {
  // Multipliers > 1
  "very": 1.5,
  "extremely": 2.0,
  "totally": 1.8,
  "really": 1.4,
  "so": 1.3,
  "incredibly": 2.0,
  "highly": 1.6,
  "completely": 1.8,
  "absolutely": 1.8,
  "supremely": 2.0,
  "deeply": 1.5,
  "exceptionally": 1.9,
  "terribly": 1.4, // e.g., "terribly good"
  "fully": 1.3,
  "quite": 1.2,
  "especially": 1.4,
  "too": 1.2,
  
  // Multipliers < 1
  "slightly": 0.6,
  "somewhat": 0.7,
  "barely": 0.5,
  "hardly": 0.5,
  "a bit": 0.8,
  "little": 0.8,
  "mildly": 0.7,
  "partially": 0.8,
  "scarcely": 0.6
};

// Direct emoji mappings to sentiment scores
const EMOJI_SENTIMENT = {
  // Positive
  "😊": 2, "😀": 2, "😁": 2, "😂": 1.5, "🤣": 2, "😃": 2, "😄": 2, "😅": 1.5, "😆": 2, "😉": 1.5,
  "😍": 3.5, "🥰": 3.5, "😘": 3, "😙": 2, "😚": 2, "😋": 2.5, "😛": 1.5, "😜": 1.5, "🤪": 1.5, "😝": 1.5,
  "🤗": 2.5, "🤩": 3.5, "😎": 2.5, "🥳": 3.5, "😻": 3, "❤️": 4, "💖": 4, "💕": 3.5, "💙": 3, "💚": 3,
  "💛": 3, "💜": 3, "🧡": 3, "🖤": 2, "🤍": 2.5, "🤎": 2, "💎": 2, "✨": 3, "🌟": 3, "⭐": 2,
  "👍": 2.5, "👌": 2, "✌️": 1.5, "🤞": 1.5, "🤟": 2.5, "🤘": 2, "👏": 2.5, "🙌": 3, "💪": 3, "🎉": 3.5,
  "🎊": 3, "🎈": 2.5, "🎁": 3, "🏆": 4, "🥇": 4, "🔥": 3, "🚀": 3.5, "💯": 4, "🌈": 3, "☀️": 2,
  
  // Negative
  "😢": -2, "😭": -3, "😭": -3, "🥺": -1, "😩": -2, "😫": -2, "😖": -2, "😣": -2, "☹️": -2, "🙁": -1.5,
  "😕": -1, "😟": -1.5, "😰": -2.5, "😥": -2, "😓": -2, "💀": -1.5, "☠️": -2, "👿": -3, "😈": -1.5,
  "😡": -3.5, "😠": -3, "🤬": -4, "😤": -2, "👿": -3, "👹": -2.5, "👺": -2.5, "💩": -2.5, "🤮": -3.5, "🤢": -3,
  "🤕": -2, "🤒": -2, "😷": -1.5, "🤐": -1, "😴": -0.5, "🥱": -0.5, "❌": -2, "🚫": -2, "🛑": -2,
  "👎": -2.5, "👊": -1.5, "💔": -3.5, "💢": -2.5, "💣": -3, "💥": -1.5, "⚠️": -1, "💤": -0.5, "🌧️": -1,
  "⛈️": -2, "👻": -1, "🤡": -1, "🖕": -4
};

// Word category mappings for checking emotions (Joy, Sadness, Anger, Fear, Surprise)
const EMOTION_LEXICON = {
  joy: [
    "happy", "joy", "cheerful", "glad", "delight", "delighted", "love", "loved", "loving", "smile", "smiling",
    "laugh", "laughing", "excited", "exciting", "excitement", "celebrate", "celebrating", "celebration",
    "excellent", "wonderful", "amazing", "awesome", "great", "party", "winner", "win", "winning", "victory",
    "fabulous", "superb", "satisfy", "satisfied", "satisfaction", "pleasure", "pleasant", "proud", "pride",
    "grateful", "gratitude", "thankful", "blessed", "optimistic", "eager", "vibrant", "lively", "thrilled", "heavenly"
  ],
  sadness: [
    "sad", "unhappy", "cry", "crying", "cried", "grief", "sorrow", "tear", "tears", "alone", "depressed",
    "depression", "lonely", "loneliness", "disappointed", "disappointment", "hurt", "pain", "painful",
    "miss", "missing", "lost", "broken", "grieve", "grieving", "mourn", "mourning", "misery", "miserable",
    "gloomy", "heartbroken", "melancholy", "downcast", "woeful", "regret", "regretted", "regretting", "helpless",
    "hopeless", "weep", "weeping", "ruin", "ruined", "abandoned", "devastated"
  ],
  anger: [
    "angry", "hate", "hated", "hating", "mad", "furious", "fury", "rage", "raging", "annoyed", "annoying",
    "annoyance", "irritated", "irritating", "irritation", "disgust", "disgusted", "disgusting", "garbage",
    "suck", "sucks", "trash", "stupid", "worst", "terrible", "offensive", "hate", "scam", "fraud", "liar",
    "cheat", "hostile", "hostility", "resent", "resentful", "pissed", "outrage", "outraged", "spite", "bitter",
    "venomous", "provoke", "provoked", "provoking", "wrath"
  ],
  fear: [
    "afraid", "scared", "fear", "fearing", "fearful", "panic", "panicking", "panicked", "worry", "worrying",
    "worried", "anxious", "anxiety", "threat", "threaten", "threatening", "danger", "dangerous", "terror",
    "terrorist", "terrorize", "spooky", "horror", "frightened", "fright", "frightening", "creepy", "dread",
    "dreadful", "insecure", "nervous", "nervousness", "coward", "alarm", "alarmed", "suspicious", "shaking",
    "nightmare", "phobia", "vulnerable", "intimidated"
  ],
  surprise: [
    "shocked", "shock", "shocking", "surprised", "surprise", "surprising", "wow", "amazing", "unexpected",
    "unbelievable", "omg", "sudden", "suddenly", "extraordinary", "wonder", "wonderful", "astonished",
    "astonishing", "astonishment", "startled", "astounded", "stunned", "jaw-dropping", "incredible",
    "miracle", "miraculous", "spectacular", "mind-blowing", "unforeseen", "reveal", "revealed", "discovery"
  ]
};

// Support exporting if run in environment supporting modules, otherwise bind to global scope
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { DEFAULT_LEXICON, NEGATIONS, INTENSIFIERS, EMOJI_SENTIMENT, EMOTION_LEXICON };
} else {
  window.DEFAULT_LEXICON = DEFAULT_LEXICON;
  window.NEGATIONS = NEGATIONS;
  window.INTENSIFIERS = INTENSIFIERS;
  window.EMOJI_SENTIMENT = EMOJI_SENTIMENT;
  window.EMOTION_LEXICON = EMOTION_LEXICON;
}
