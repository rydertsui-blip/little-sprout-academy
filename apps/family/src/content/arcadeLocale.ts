import {
  MEMORY_FLIP_DECKS,
  MONSTER_STAGES,
  SORTING_ROUNDS,
  STORY_QUESTS,
  type MemoryFlipDeck,
  type MonsterStage,
  type SortingRound,
  type StoryQuest
} from "./arcade";

type DeckEn = {
  title: string;
  subtitle: string;
  introAudio: string;
  pairs?: Record<string, { leftAudio?: string; rightAudio?: string }>;
};

type RoundEn = {
  title: string;
  introAudio: string;
  leftBasketTitle: string;
  leftBasketHint: string;
  rightBasketTitle: string;
  rightBasketHint: string;
  items?: Record<string, { audioText?: string; explain: string }>;
};

type StageEn = {
  title: string;
  cravingText: string;
  cravingAudio: string;
  successText: string;
  successAudio: string;
  foods?: Record<string, { audioText?: string }>;
};

type SceneEn = {
  sceneTitle: string;
  storyText: string;
  storyAudio: string;
  questionText: string;
  options: string[];
  correctAnswer: string;
  hintText: string;
  successText: string;
};

type QuestEn = {
  title: string;
  subtitle: string;
  introAudio: string;
  completionAudio: string;
  scenes: Record<string, SceneEn>;
};

const DECKS_EN: Record<string, DeckEn> = {
  "pinyin-hanzi": {
    title: "Hanzi & Pinyin Match",
    subtitle: "Match each character with its pinyin",
    introAudio: "Flip two cards and match each hanzi with its pinyin!",
    pairs: {
      "m-shan": { rightAudio: "shan" },
      "m-shui": { rightAudio: "shui" },
      "m-hua": { rightAudio: "hua" },
      "m-niao": { rightAudio: "niao" },
      "m-shu": { rightAudio: "shu" },
      "m-ming": { rightAudio: "ming" }
    }
  },
  "math-mental": {
    title: "Mental Maths Match",
    subtitle: "Match each sum with its answer",
    introAudio: "Work it out, flip it over, and match each sum with its answer!",
    pairs: {
      "m-add15": { leftAudio: "7 plus 8", rightAudio: "fifteen" },
      "m-mul12": { leftAudio: "3 times 4", rightAudio: "twelve" },
      "m-sub14": { leftAudio: "20 minus 6", rightAudio: "fourteen" },
      "m-add18": { leftAudio: "9 plus 9", rightAudio: "eighteen" },
      "m-div4": { leftAudio: "16 divided by 4", rightAudio: "four" },
      "m-mul20": { leftAudio: "4 times 5", rightAudio: "twenty" }
    }
  },
  "chinese-antonyms": {
    title: "Opposites Match",
    subtitle: "Pair up words that mean the opposite",
    introAudio: "Find two words that mean the opposite, and match them up!"
  },
  "english-tenses": {
    title: "Past Tense Match",
    subtitle: "Match each verb with its past tense",
    introAudio: "Match each English verb with its past tense partner!"
  }
};

const ROUNDS_EN: Record<string, RoundEn> = {
  "odd-even-sort": {
    title: "Odd & Even Hoops",
    introAudio: "Look at the ones digit! 1, 3, 5, 7 and 9 go in the odd hoop. 0, 2, 4, 6 and 8 go in the even hoop!",
    leftBasketTitle: "Odd hoop",
    leftBasketHint: "ones digit 1, 3, 5, 7, 9",
    rightBasketTitle: "Even hoop",
    rightBasketHint: "ones digit 0, 2, 4, 6, 8",
    items: {
      "s-17": { audioText: "seventeen", explain: "17 ends in 7, so it is an odd number." },
      "s-24": { audioText: "twenty-four", explain: "24 ends in 4 and pairs up evenly, so it is even." },
      "s-39": { audioText: "thirty-nine", explain: "39 ends in 9, so it is an odd number." },
      "s-50": { audioText: "fifty", explain: "50 ends in 0, so it is an even number." },
      "s-63": { audioText: "sixty-three", explain: "63 ends in 3, so it is an odd number." },
      "s-88": { audioText: "eighty-eight", explain: "88 ends in 8, so it is an even number." }
    }
  },
  "radical-sort": {
    title: "Radical Basket",
    introAudio: "Look at the radical! Water words go in the water radical basket, and tree words go in the wood radical basket.",
    leftBasketTitle: "氵 water basket",
    leftBasketHint: "rivers, sea, washing",
    rightBasketTitle: "木 wood basket",
    rightBasketHint: "trees, forest, timber",
    items: {
      "s-he": { audioText: "河，小河", explain: "河 has the water radical on the left, so it is about water." },
      "s-lin": { audioText: "林，树林", explain: "林 is made of two 木, so it has the wood radical." },
      "s-hai": { audioText: "海，大海", explain: "海 has the water radical on the left." },
      "s-shu": { audioText: "树，大树", explain: "树 has the wood radical on the left." },
      "s-xi": { audioText: "洗，洗手", explain: "洗 has the water radical — you wash with water." },
      "s-xiao": { audioText: "校，学校", explain: "校 has the wood radical on the left." }
    }
  },
  "pinyin-flat-retroflex": {
    title: "Flat or Curled Tongue",
    introAudio: "Listen to the sound! z, c and s are flat tongue sounds. zh, ch and sh curl the tongue.",
    leftBasketTitle: "Flat (z / c / s)",
    leftBasketHint: "三、草、足",
    rightBasketTitle: "Curled (zh / ch / sh)",
    rightBasketHint: "山、水、车",
    items: {
      "s-shan": { explain: "山 is shān — it starts with the curled sound sh." },
      "s-cao": { explain: "草 is cǎo — it starts with the flat sound c." },
      "s-shui": { explain: "水 is shuǐ — it starts with the curled sound sh." },
      "s-san": { explain: "三 is sān — it starts with the flat sound s." },
      "s-che": { explain: "车 is chē — it starts with the curled sound ch." },
      "s-zu": { explain: "足 is zú — it starts with the flat sound z." }
    }
  },
  "english-noun-verb": {
    title: "Noun or Verb",
    introAudio: "Sort each English word into the noun basket or the action verb basket!",
    leftBasketTitle: "Nouns（物品与动物）",
    leftBasketHint: "apple, rabbit, pencil",
    rightBasketTitle: "Verbs（动作词）",
    rightBasketHint: "jump, clap, read",
    items: {
      "s-apple": { explain: "Apple is a fruit noun!" },
      "s-jump": { explain: "Jump is an action verb!" },
      "s-rabbit": { explain: "Rabbit is an animal noun!" },
      "s-clap": { explain: "Clap is an action verb!" },
      "s-pencil": { explain: "Pencil is a thing, so it is a noun!" },
      "s-went": { explain: "Went is the past tense action verb of go!" }
    }
  }
};

const STAGES_EN: Record<string, StageEn> = {
  "monster-math-12": {
    title: "Level 1: Cookies that make 12",
    cravingText: "Rumble rumble… I'm so hungry! Feed me 3 cookies whose answer is 12!",
    cravingAudio: "I'm so hungry! Feed me three cookies whose answer is twelve!",
    successText: "Munch munch, yummy! You found every sum that makes 12!",
    successAudio: "Munch munch, yummy! You found every sum that makes twelve!",
    foods: {
      "f-1": { audioText: "6 plus 6" },
      "f-2": { audioText: "3 times 4" },
      "f-3": { audioText: "15 minus 3" },
      "f-4": { audioText: "5 plus 6" },
      "f-5": { audioText: "2 times 5" },
      "f-6": { audioText: "18 minus 4" }
    }
  },
  "monster-grass-radical": {
    title: "Level 2: Grass radical berries",
    cravingText: "I want 3 hanzi with the grass radical 艹 — words about plants!",
    cravingAudio: "I want three hanzi with the grass radical, words about plants!",
    successText: "So tasty! 花, 草 and 苗 all have the grass radical. Well done!",
    successAudio: "So tasty! Flower, grass and sprout all have the grass radical. Well done!"
  },
  "monster-math-20": {
    title: "Level 3: Burgers that make 20",
    cravingText: "I want to grow tall! Feed me 3 burgers whose answer is 20!",
    cravingAudio: "I want to grow tall! Feed me three burgers whose answer is twenty!",
    successText: "Wow, I'm full! Your mental maths is fast and right!",
    successAudio: "Wow, I'm full! Your mental maths is fast and right!",
    foods: {
      "f-20a": { audioText: "12 plus 8" },
      "f-20b": { audioText: "4 times 5" },
      "f-20c": { audioText: "25 minus 5" },
      "f-20d": { audioText: "11 plus 8" },
      "f-20e": { audioText: "3 times 6" },
      "f-20f": { audioText: "24 minus 6" }
    }
  },
  "monster-english-past": {
    title: "Level 4: Past tense candy",
    cravingText: "Yummy! Please feed me 3 English past tense verbs!",
    cravingAudio: "Please feed me three English past tense verbs!",
    successText: "Yummy! Went, saw and played are all past tense verbs!",
    successAudio: "Yummy! Went, saw and played are all past tense verbs!"
  }
};

const QUESTS_EN: Record<string, QuestEn> = {
  "quest-rainbow-river": {
    title: "Book 1: Sprout fixes the rainbow bridge",
    subtitle: "A 3-act quest with a balance puzzle, a hanzi riddle and polite English",
    introAudio: "Welcome to the interactive story quest! Today we help Sprout solve three locks and fix the bridge over Rainbow River!",
    completionAudio: "Well done! You solved every lock and helped Sprout cross Rainbow River!",
    scenes: {
      "scene-1": {
        sceneTitle: "Act 1: Grandpa Carpenter's balance puzzle",
        storyText: "Sprout reaches Rainbow River and finds one plank missing from the wooden bridge. Grandpa Carpenter points at his balance: “1 big plank weighs the same as 2 medium planks, and 1 medium plank weighs the same as 3 small blocks. So how many small blocks balance 1 big plank?”",
        storyAudio: "One big plank weighs the same as two medium planks. One medium plank weighs the same as three small blocks. How many small blocks balance one big plank?",
        questionText: "How many small blocks equal 1 big plank?",
        options: ["6 blocks", "5 blocks", "4 blocks"],
        correctAnswer: "6 blocks",
        hintText: "1 medium plank is 3 small blocks, so 2 medium planks are 3 + 3, or 2 times 3.",
        successText: "That's it! 2 × 3 = 6 blocks. Grandpa hands Sprout the plank."
      },
      "scene-2": {
        sceneTitle: "Act 2: The hanzi riddle on the stone tablet",
        storyText: "With the plank in hand, the stone tablet by the bridge glows with a riddle: “On the left the sun shines, on the right the moon smiles. Together they shine bright, and tomorrow comes into sight.”",
        storyAudio: "On the left the sun shines, on the right the moon smiles. Together they shine bright, and tomorrow comes into sight. Which hanzi is it?",
        questionText: "The sun 日 and the moon 月 join together. Which hanzi is it?",
        options: ["明", "林", "草"],
        correctAnswer: "明",
        hintText: "Sun 日 on the left, moon 月 on the right — together they make 明, as in 明天, tomorrow.",
        successText: "Clever! 日 + 月 = 明. The stone door opens."
      },
      "scene-3": {
        sceneTitle: "Act 3: Ask politely to borrow a tool",
        storyText: "Sprout needs to nail the plank down and must borrow a hammer from Uncle Bear across the river. Which English sentence should Sprout use to ask politely?",
        storyAudio: "Sprout wants to ask Uncle Bear politely for help. Which English sentence should Sprout use?",
        questionText: "Choose the politest way to ask for help:",
        options: ["Can you help me, please?", "Go away now!", "This is a red apple."],
        correctAnswer: "Can you help me, please?",
        hintText: "When you ask someone for help politely, remember to say please.",
        successText: "So polite! Uncle Bear lends the hammer and the rainbow bridge is fixed!"
      }
    }
  },
  "quest-star-forest": {
    title: "Book 2: Idioms in the star forest",
    subtitle: "A quest with idiom wisdom, nature science and number patterns",
    introAudio: "Book two begins! Follow Sprout into the star forest and unlock the secrets of idioms and nature!",
    completionAudio: "The star chest is open! You know your idioms, your science and your number patterns. Amazing!",
    scenes: {
      "scene-2-1": {
        sceneTitle: "Act 1: The frog in the old well",
        storyText: "At the forest gate sits an old well. A little frog at the bottom looks up and says, “The sky is only as big as the well opening!” A bird flies by: “Hop out and see — the sky is endless!”",
        storyAudio: "A little frog at the bottom of the well thinks the sky is only as big as the well opening. What is the name of this Chinese idiom story?",
        questionText: "Which Chinese idiom tells this story?",
        options: ["井底之蛙", "守株待兔", "画龙点睛"],
        correctAnswer: "井底之蛙",
        hintText: "A frog 蛙 at the bottom of the well 井底 — put the four characters together.",
        successText: "Right! 井底之蛙 reminds us to stand higher and look further."
      },
      "scene-2-2": {
        sceneTitle: "Act 2: How a butterfly grows",
        storyText: "Out of the well, Sprout spots a butterfly in the flowers. “Do you know what I looked like before I grew wings?” she asks.",
        storyAudio: "What did the beautiful butterfly look like before it grew wings?",
        questionText: "A caterpillar spins a cocoon. What comes out?",
        options: ["A butterfly", "A fish", "The moon"],
        correctAnswer: "A butterfly",
        hintText: "egg → caterpillar → pupa → butterfly!",
        successText: "Exactly! A caterpillar becomes a butterfly. That is nature's little miracle."
      },
      "scene-2-3": {
        sceneTitle: "Act 3: The star chest number code",
        storyText: "Night falls, and glowing numbers appear on the star chest: 4, 8, 12, 16, ___. Fill in the next number and the chest will open!",
        storyAudio: "The numbers on the chest are four, eight, twelve and sixteen. What comes next in the pattern?",
        questionText: "4, 8, 12, 16, ___ What comes next?",
        options: ["20", "18", "24"],
        correctAnswer: "20",
        hintText: "Add 4 each time: 4×1=4, 4×2=8, 4×3=12, 4×4=16, so 4×5=?",
        successText: "Ding! 16 + 4 = 20. The chest opens and growth stars fly out!"
      }
    }
  }
};

export function arcadeDecks(en: boolean): MemoryFlipDeck[] {
  if (!en) return MEMORY_FLIP_DECKS;
  return MEMORY_FLIP_DECKS.map((deck) => {
    const extra = DECKS_EN[deck.id];
    if (!extra) return deck;
    return {
      ...deck,
      title: extra.title,
      subtitle: extra.subtitle,
      introAudio: extra.introAudio,
      pairs: deck.pairs.map((pair) => {
        const over = extra.pairs?.[pair.id];
        return over ? { ...pair, ...over } : pair;
      })
    };
  });
}

export function arcadeRounds(en: boolean): SortingRound[] {
  if (!en) return SORTING_ROUNDS;
  return SORTING_ROUNDS.map((round) => {
    const extra = ROUNDS_EN[round.id];
    if (!extra) return round;
    return {
      ...round,
      title: extra.title,
      introAudio: extra.introAudio,
      leftBasketTitle: extra.leftBasketTitle,
      leftBasketHint: extra.leftBasketHint,
      rightBasketTitle: extra.rightBasketTitle,
      rightBasketHint: extra.rightBasketHint,
      items: round.items.map((item) => {
        const over = extra.items?.[item.id];
        return over ? { ...item, ...over } : item;
      })
    };
  });
}

export function arcadeStages(en: boolean): MonsterStage[] {
  if (!en) return MONSTER_STAGES;
  return MONSTER_STAGES.map((stage) => {
    const extra = STAGES_EN[stage.id];
    if (!extra) return stage;
    return {
      ...stage,
      title: extra.title,
      cravingText: extra.cravingText,
      cravingAudio: extra.cravingAudio,
      successText: extra.successText,
      successAudio: extra.successAudio,
      lang: "en-US",
      foods: stage.foods.map((food) => {
        const over = extra.foods?.[food.id];
        return over ? { ...food, ...over } : food;
      })
    };
  });
}

export function arcadeQuests(en: boolean): StoryQuest[] {
  if (!en) return STORY_QUESTS;
  return STORY_QUESTS.map((quest) => {
    const extra = QUESTS_EN[quest.id];
    if (!extra) return quest;
    return {
      ...quest,
      title: extra.title,
      subtitle: extra.subtitle,
      introAudio: extra.introAudio,
      completionAudio: extra.completionAudio,
      scenes: quest.scenes.map((scene) => {
        const over = extra.scenes[scene.id];
        return over ? { ...scene, ...over } : scene;
      })
    };
  });
}

export const ARCADE_FEEDBACK = {
  zh: {
    sortRight: (explain: string) => `投进啦！${explain}`,
    sortWrong: (explain: string) => `差一点点！再看一次：${explain}`,
    feedRight: (label: string, left: number) => `阿姆阿姆！「${label}」真好吃！还要吃 ${left} 个！`,
    feedWrong: (label: string) => `哎呀，「${label}」不是我想要吃的哦，不要气馁，换旁边那块试试！`,
    sceneWrong: (hint: string) => `别着急，听小芽老师提示：${hint}`
  },
  en: {
    sortRight: (explain: string) => `In the right hoop! ${explain}`,
    sortWrong: (explain: string) => `Almost! Look again: ${explain}`,
    feedRight: (label: string, left: number) => `Munch! “${label}” was yummy! ${left} more to go!`,
    feedWrong: (label: string) => `Oops, “${label}” is not what I want. Try the one next to it!`,
    sceneWrong: (hint: string) => `Take your time — Sprout's hint: ${hint}`
  }
} as const;
