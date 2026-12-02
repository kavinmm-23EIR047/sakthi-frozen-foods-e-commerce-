export type RecipeCategoryId = 'cooking' | 'fry';
export type RecipeProteinId = 'chicken' | 'mutton' | 'fish' | 'prawn' | 'liver' | 'starters';

export interface RecipeIngredientGroup {
  groupTitle: string;
  items: string[];
}

export interface RecipeStep {
  title: string;
  instruction: string;
  tip?: string;
  duration?: string;
}

export interface RecipeItem {
  slug: string;
  title: string;
  subtitle: string;
  category: RecipeCategoryId;
  protein: RecipeProteinId;
  isFeatured?: boolean;
  isNew?: boolean;
  badge?: string;
  prepTime: string;
  cookTime: string;
  totalTime: string;
  servings: string;
  difficulty: 'Easy' | 'Medium';
  spiceLevel: 'Mild' | 'Medium' | 'Spicy';
  image: string;
  shortTip: string;
  storyIntro: string;
  veganNote?: string;
  matchCodes: string[];
  matchKeywords: string[];
  ingredientGroups: RecipeIngredientGroup[];
  steps: RecipeStep[];
  proTips: string[];
  servingSuggestions: string[];
}

export interface RecipeCategoryMeta {
  id: RecipeCategoryId;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  image: string;
  highlights: string[];
}

export interface RecipeProteinMeta {
  id: RecipeProteinId;
  title: string;
  shortLabel: string;
  description: string;
  prepGuide: string;
  image: string;
  matchCodes: string[];
  matchKeywords: string[];
}

export const RECIPE_CATEGORIES: RecipeCategoryMeta[] = [
  {
    id: 'cooking',
    title: 'Cooking Recipes',
    shortTitle: 'Cooking',
    tagline: 'Dum Biryanis, Kanthari & Chettinad Curries, and Traditional Kulambu',
    description:
      'Hearty one-pot dum biryanis, fiery Kerala Kanthari curry, roasted Chettinad masala, and tangy coastal kulambu crafted specifically for Sakthi 100% vegan mock meats.',
    image: '/assets/recipes/veg-chicken-biryani.jpg',
    highlights: ['Veg Chicken & Mutton Biryani', 'Kanthari & Chettinad Curry', 'Meen & Eral Kulambu'],
  },
  {
    id: 'fry',
    title: 'Fry & Chukka Recipes',
    shortTitle: 'Fry & Chukka',
    tagline: 'Pepper Chicken, Pallipalayam, Chinthamani, Mutton Chukka, 65 & Tawa Fry',
    description:
      'Sizzling Kongunadu dry fries, smoky iron-kadai pepper roasts, crispy eggless 65, coastal tawa fry, and quick air-fry starter platters.',
    image: '/assets/recipes/veg-mutton-chukka.jpg',
    highlights: ['Pepper Chicken & Mutton Chukka', 'Pallipalayam & Chinthamani', 'Eggless 65 & Tawa Fry'],
  },
];

export const RECIPE_PROTEINS: RecipeProteinMeta[] = [
  {
    id: 'chicken',
    title: 'Vegan Chicken',
    shortLabel: 'Vegan Chicken',
    description:
      'Tender, fibrous plant-protein chunks ideal for Dum Biryani, Pepper Chicken, Kanthari Curry, Chettinad, Pallipalayam, Chinthamani & Crispy 65.',
    prepGuide:
      'Thaw Sakthi Veg Chicken for 10–15 minutes at room temperature. Avoid harsh pressure-cooking—our plant chunks are already tender and absorb spices best in 5–12 minutes of gentle searing or simmering.',
    image: '/assets/recipes/veg-chettinad-chicken.jpg',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
  },
  {
    id: 'mutton',
    title: 'Vegan Mutton',
    shortLabel: 'Vegan Mutton',
    description:
      'Meaty, juicy plant-based chunks built for Coimbatore Dum Biryani, Kongu Pepper Chukka, and Chettinad Gravy.',
    prepGuide:
      'Let Sakthi Veg Mutton thaw slightly for 10 minutes, then pat dry before searing in oil so the edges caramelize while the inside stays juicy and absorbs cracked pepper and whole spices.',
    image: '/assets/recipes/veg-mutton-chukka.jpg',
    matchCodes: ['001'],
    matchKeywords: ['veg mutton'],
  },
  {
    id: 'fish',
    title: 'Vegan Fish & Vanjaram',
    shortLabel: 'Vegan Fish',
    description:
      'Flaky plant-based Vanjaram steaks and Kulambu cuts tailored for tawa fry and tangy tamarind fish curries.',
    prepGuide:
      'Handle gently once thawed. For Kulambu, slide pieces in during the final 6–8 minutes on low simmer; for Tawa Fry, rub spice paste lightly and sear 3–4 minutes per side on medium heat.',
    image: '/assets/recipes/veg-fish-tawa-fry.jpg',
    matchCodes: ['006', '007', '003', '015'],
    matchKeywords: ['vanjaram', 'kulambu fish', 'veg fish'],
  },
  {
    id: 'prawn',
    title: 'Vegan Prawn',
    shortLabel: 'Vegan Prawn',
    description:
      'Pre-cleaned, zero-waste plant-based prawns with a crisp bite for coastal Eral Varuval and Eral Kuzhambu.',
    prepGuide:
      'Zero deveining required! Thaw for 8–10 minutes, toss in spice marinade, and cook on medium heat for just 6–10 minutes so they keep their signature snappy texture.',
    image: '/assets/recipes/veg-prawn-varuval.jpg',
    matchCodes: ['004'],
    matchKeywords: ['veg prawn'],
  },
  {
    id: 'liver',
    title: 'Vegan Liver',
    shortLabel: 'Vegan Liver',
    description:
      'Richly spiced plant-based liver alternative ideal for pepper fry, tawa roast, and Coimbatore-style semi-gravy.',
    prepGuide:
      'Already mildly seasoned in the pack. Thaw for 10 minutes and sauté directly with caramelized shallots, curry leaves, fennel, and crushed black pepper for 6–8 minutes.',
    image:
      'https://res.cloudinary.com/q4rjd6rf/image/upload/f_auto,q_auto:good/v1/sakthi-frozen-foods/products/yyqtudool7vrsi2nnvgr?_a=BAMAROGo0',
    matchCodes: ['005'],
    matchKeywords: ['veg liver'],
  },
  {
    id: 'starters',
    title: 'Vegan Starters & Cutlets',
    shortLabel: 'Vegan Starters',
    description:
      '100% vegan Nuggets, Lollipops, Chicken & Mutton Cutlets, and Kheema Balls ready for parties & chaat.',
    prepGuide:
      'Cook straight from frozen! Deep-fry in hot oil (175°C) for 3–4 mins, pan-sear with 1 tbsp oil, or air-fry at 180°C for 8–10 mins flipping halfway for golden crunch.',
    image: '/assets/recipes/veg-starters-platter.jpg',
    matchCodes: ['008', '009', '010', '011', '012', '024', '025', '026', '027', '028'],
    matchKeywords: ['nugets', 'nuggets', 'lolipop', 'lollipop', 'cutlet', 'kheema'],
  },
];

export const ALL_RECIPES: RecipeItem[] = [
  // =========================================================================
  // 1. CLASSIC SOUTH INDIAN VEG CHICKEN BIRYANI
  // =========================================================================
  {
    slug: 'south-indian-veg-chicken-biryani',
    title: 'Classic South Indian Veg Chicken Biryani',
    subtitle: 'Fragrant Seeraga Samba or Basmati Dum Biryani for 4 to 5 People',
    category: 'cooking',
    protein: 'chicken',
    isFeatured: true,
    badge: 'Signature Biryani',
    prepTime: '30 mins',
    cookTime: '35 mins',
    totalTime: '1 hr 5 mins',
    servings: '4–5 servings',
    difficulty: 'Medium',
    spiceLevel: 'Medium',
    image: '/assets/recipes/veg-chicken-biryani.jpg',
    shortTip:
      'Marinate Sakthi Veg Chicken chunks for 25 mins, layer with soaked Seeraga Samba or Basmati rice, and rest covered on dum so every grain turns aromatic.',
    storyIntro:
      'There is nothing quite like lifting the lid off a steaming pot of South Indian biryani on a Sunday afternoon. Made with Sakthi 100% Vegan Chicken chunks, this classic recipe gives you all the deep warmth of whole spices, fresh mint, caramelized onions, and fluffy rice—completely meat-free and ready in roughly an hour.',
    veganNote:
      '100% Vegan Tip: Traditional biryani recipes often call for plain yogurt (curd) and ghee. For a strictly 100% plant-based pot, simply swap in plain soy/peanut/coconut curd and vegan ghee or cold-pressed peanut oil—the whole spices and fresh herbs deliver the exact same authentic dum aroma!',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
    ingredientGroups: [
      {
        groupTitle: 'Rice & Marinade',
        items: [
          '2 cups basmati or Seeraga Samba rice, rinsed and soaked for 20–30 minutes',
          '500 g Sakthi Veg Chicken pieces (thawed gently for 10–15 mins)',
          '1/2 cup plain plant-based yogurt (soy/coconut curd) or regular curd',
          '1 tbsp fresh ginger-garlic paste',
          '1 tsp red chili powder',
          '1/2 tsp turmeric powder',
          '1 tbsp lemon juice',
          'Salt, to taste',
        ],
      },
      {
        groupTitle: 'Whole Spices & Masala Base',
        items: [
          '2 tbsp vegan ghee (or ghee) + 2 tbsp peanut or vegetable oil',
          '1 bay leaf',
          '1-inch cinnamon stick',
          '3–4 green cardamoms',
          '4 cloves',
          '1 star anise',
          '2 medium onions, thinly sliced',
          '4–6 green chilies, slit',
          '2 medium tomatoes, chopped',
          '1 tbsp coriander powder',
          '1/4 cup fresh mint leaves, chopped',
          '1/4 cup fresh coriander leaves (cilantro), chopped',
          '3 to 3.5 cups water (adjust to 1.5–1.75 cups per cup of rice depending on grain and pot)',
        ],
      },
    ],
    steps: [
      {
        title: 'Marinate the Veg Chicken',
        duration: '20–30 mins',
        instruction:
          'Mix the thawed Sakthi Veg Chicken with yogurt/curd, ginger-garlic paste, red chili powder, turmeric, lemon juice, and salt. Let it rest for at least 20–30 minutes while rinsing and soaking the rice.',
        tip: 'Resting lets the plant fibers drink in the ginger-garlic and spice marinade before hitting the pot.',
      },
      {
        title: 'Temper Whole Spices',
        duration: '1 min',
        instruction:
          'Heat vegan ghee (or ghee) and oil in a heavy-bottomed pot over medium heat. Add the bay leaf, cinnamon, cardamom, cloves, and star anise for a few seconds until fragrant.',
      },
      {
        title: 'Sauté Aromatics',
        duration: '7–9 mins',
        instruction:
          'Add sliced onions and slit green chilies. Cook steadily over medium heat until the onions turn soft and light golden brown.',
        tip: 'Take your time browning the onions—golden caramelized onions give South Indian biryani its rich natural sweetness and colour.',
      },
      {
        title: 'Build the Masala',
        duration: '5–6 mins',
        instruction:
          'Stir in chopped tomatoes and cook until soft. Add coriander powder, mint, and coriander leaves, and mix well until aromatic.',
      },
      {
        title: 'Cook the Veg Chicken',
        duration: '2–3 mins',
        instruction:
          'Add the marinated veg chicken. Stir gently to coat in the masala and cook covered on medium-low heat for about 2 minutes until partially seared and juices begin to release.',
        tip: 'Vegan chicken is already tender—just 2 minutes prevents over-softening before the dum stage.',
      },
      {
        title: 'Add Rice and Water',
        duration: '4–5 mins',
        instruction:
          'Drain the soaked rice. Pour in 3 to 3.5 cups water, bring to a rolling boil, and taste for salt (the broth should taste slightly bolder than normal). Gently fold in the drained rice.',
      },
      {
        title: 'Simmer on Dum',
        duration: '15–20 mins',
        instruction:
          'Once the liquid comes back to a boil, lower the heat to minimum. Cover tightly with a lid (or foil plus lid) and cook for 15–20 minutes until the rice is tender and liquid is absorbed.',
        tip: 'Place an old iron dosa tawa under the pot during dum if your burner flame runs hot to prevent bottom scorching.',
      },
      {
        title: 'Rest and Serve',
        duration: '10–15 mins',
        instruction:
          'Turn off the heat and let the pot rest covered for 10–15 minutes before fluffing gently from the sides. Serve hot!',
      },
    ],
    proTips: [
      'Use ~1.5 cups water per cup of Basmati rice and ~1.75 cups per cup of Seeraga Samba rice.',
      'Stir gently from the edges once rice is added so neither grains nor tender Veg Chicken chunks break.',
    ],
    servingSuggestions: [
      'Serve hot with chilled onion raita (plant curd or regular curd) or brinjal pachadi',
    ],
  },

  // =========================================================================
  // 2. KANTHARI (KANDHARI) VEG CHICKEN CURRY
  // =========================================================================
  {
    slug: 'kanthari-veg-chicken-curry',
    title: 'Kanthari (Kandhari) Veg Chicken Curry',
    subtitle: 'Fiery Kerala Bird’s-Eye Chili, Shallot & Creamy Coconut Milk Curry',
    category: 'cooking',
    protein: 'chicken',
    isFeatured: true,
    badge: 'Kerala Special',
    prepTime: '15 mins',
    cookTime: '22 mins',
    totalTime: '37 mins',
    servings: '4–5 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/kanthari-veg-chicken.jpg',
    shortTip:
      'Sauté crushed fresh kanthari chilies, shallots, ginger & curry leaves slowly in pure coconut oil, then finish gently with thick coconut milk without boiling.',
    storyIntro:
      'Bright, aromatic, and boldly spicy—Kerala Kanthari Chicken Curry gets its signature clean heat from fiery bird’s-eye chilies balanced by silky coconut milk and pure coconut oil. With Sakthi Veg Chicken soaking up that fragrant shallot-chili paste, it tastes incredible scooped up with warm appam or porotta.',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
    ingredientGroups: [
      {
        groupTitle: 'Veg Chicken & Kanthari Aromatics (Serves 4–5)',
        items: [
          '500 g Sakthi Veg Chicken (thawed 10 mins)',
          '10–15 fresh kanthari (bird’s-eye) chilies, crushed or ground (adjust to heat tolerance)',
          '15–20 shallots (small onions) + 1 small onion',
          '5–6 garlic cloves & 2-inch ginger piece',
          '2–3 sprigs fresh curry leaves',
        ],
      },
      {
        groupTitle: 'Spices, Base & Creamy Finish',
        items: [
          '2–3 tbsp cold-pressed coconut oil',
          '1/2 tsp turmeric powder, 1 tsp black pepper powder & 1 tsp garam masala',
          '1–2 small ripe tomatoes, chopped (optional)',
          '1–2 cups coconut milk (thin & thick) or soaked cashew paste',
          'Salt to taste',
        ],
      },
    ],
    steps: [
      {
        title: 'Prepare the Fiery Kanthari Paste',
        duration: '5 mins',
        instruction:
          'Grind or coarsely crush the kanthari chilies, shallots, small onion, ginger, and garlic together into a rustic paste (add a tablespoon of water only if needed).',
        tip: 'Crushing coarsely instead of pureeing smooth keeps the curry authentic and fragrant.',
      },
      {
        title: 'Slow-Sauté Aromatics in Coconut Oil',
        duration: '8–10 mins',
        instruction:
          'Heat coconut oil over low-to-medium flame in an earthen chatti or heavy pan. Add fresh curry leaves and the chili-shallot paste, sautéing steadily for 8–10 minutes until raw smells fade completely and oil separates.',
      },
      {
        title: 'Sear Spices & Veg Chicken',
        duration: '5 mins',
        instruction:
          'Stir in turmeric powder, black pepper powder, and optional chopped tomatoes until soft. Add the thawed Sakthi Veg Chicken and salt, tossing well until the pieces brown lightly and release savoury juices.',
      },
      {
        title: 'Simmer in Thin Coconut Milk',
        duration: '10–12 mins',
        instruction:
          'Pour in thin coconut milk (or a splash of water), cover, and simmer gently on low heat for 10–12 minutes until the Veg Chicken is deeply infused and juicy.',
      },
      {
        title: 'Thick Coconut Milk Finish & Rest',
        duration: '2 mins + rest',
        instruction:
          'Lower heat to minimum, stir in thick coconut milk (and soaked cashew paste, if using) along with garam masala. Warm gently for 1–2 minutes without letting it come to a rolling boil so the coconut milk stays velvety. Let it rest 15–20 minutes before serving.',
        tip: 'Resting allows the kanthari heat and sweet coconut richness to marry seamlessly.',
      },
    ],
    proTips: [
      'Pure coconut oil and fresh shallots are non-negotiable for true Kerala kanthari aroma.',
      'Never boil rapidly once thick coconut milk goes in—gentle warming keeps the gravy silky and unbroken.',
    ],
    servingSuggestions: [
      'Serve warm with lacy Appam, Idiyappam, Puttu, Kappa (tapioca), or flaky Kerala Parotta',
    ],
  },

  // =========================================================================
  // 3. VEG CHETTINAD CHICKEN CURRY
  // =========================================================================
  {
    slug: 'veg-chettinad-chicken',
    title: 'Veg Chettinad Chicken Curry',
    subtitle: 'Freshly Roasted Whole Spices, Kalpasi & Coconut Tamil Curry',
    category: 'cooking',
    protein: 'chicken',
    isFeatured: true,
    badge: 'Chettinad Classic',
    prepTime: '25 mins',
    cookTime: '22 mins',
    totalTime: '47 mins',
    servings: '4 servings',
    difficulty: 'Medium',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/veg-chettinad-chicken.jpg',
    shortTip:
      'Toast coriander, pepper, fennel, poppy seeds & kalpasi gently on low heat before adding coconut, then blend smooth into a rich Chettinad gravy.',
    storyIntro:
      'Chettinad cuisine is loved across India for its unmistakable freshly ground masala—warm star anise, peppery heat, subtle stone flower (kalpasi), and nutty roasted coconut. Paired with tender Sakthi Veg Chicken chunks, this aromatic gravy shines alongside steamed rice, parotta, or crisp dosa.',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
    ingredientGroups: [
      {
        groupTitle: 'For Marinating & Cooking (Serves 4)',
        items: [
          '500 g Sakthi Veg Chicken pieces (thawed 10 mins)',
          '3–4 tbsp gingelly (sesame) or vegetable oil',
          '2 large onions, finely chopped',
          '2 medium tomatoes, chopped',
          '1.5 tbsp ginger-garlic paste',
          '2 sprigs fresh curry leaves',
          '1/2 tsp turmeric powder',
          '1–1.5 cups water (adjust for desired gravy thickness)',
          'Salt to taste & fresh chopped coriander leaves for garnish',
        ],
      },
      {
        groupTitle: 'For the Fresh Chettinad Masala Paste',
        items: [
          '1.5 tbsp coriander seeds & 1 tbsp whole black peppercorns',
          '1.5 tsp fennel seeds, 1 tsp cumin seeds & 1.5 tsp poppy seeds (khus khus)',
          '4–6 dried red chillies (adjust to heat preference)',
          '1 small cinnamon stick (1 inch), 3–4 cloves, 3 green cardamom pods & 1/2 star anise',
          'Small pinch of kalpasi / black stone flower (optional, gives authentic aroma)',
          '1/3 cup grated fresh or desiccated coconut',
        ],
      },
    ],
    steps: [
      {
        title: 'Marinate the Veg Chicken',
        duration: '20–30 mins',
        instruction:
          'Toss the thawed Sakthi Veg Chicken with 1/2 tsp turmeric powder, 1 tsp ginger-garlic paste, and a pinch of salt. Set aside for 20–30 minutes while preparing the roasted masala.',
      },
      {
        title: 'Roast & Grind the Chettinad Masala',
        duration: '5 mins',
        instruction:
          'Dry-roast coriander seeds, peppercorns, fennel, cumin, poppy seeds, dried red chillies, cinnamon, cloves, cardamom, star anise, and kalpasi on low heat for 2–3 minutes until fragrant. Add grated coconut and toast briefly for 30–60 seconds. Cool completely, then blend with a little water into a smooth or slightly coarse paste.',
      },
      {
        title: 'Sauté Aromatics',
        duration: '7 mins',
        instruction:
          'Heat gingelly/sesame oil in a heavy pan. Crackle curry leaves, add finely chopped onions, and sauté until golden brown. Stir in the remaining ginger-garlic paste and cook for 1 minute until the raw aroma fades.',
      },
      {
        title: 'Cook Tomatoes & Chettinad Paste',
        duration: '6 mins',
        instruction:
          'Add chopped tomatoes and cook until soft and mushy. Stir in the freshly ground Chettinad masala paste and cook for 3 minutes until aromatic and oil begins to separate along the edges.',
      },
      {
        title: 'Sear & Simmer Veg Chicken Until Done',
        duration: '10 mins',
        instruction:
          'Add the marinated Veg Chicken and coat thoroughly in the masala. Sear for 4–5 minutes on medium-high heat, pour in 1–1.5 cups water, add salt to taste, cover, and simmer on low-medium heat for 5–7 minutes until tender and rich.',
        tip: 'Searing before adding water builds deep caramelization while keeping the Veg Chicken chunks nicely intact.',
      },
      {
        title: 'Garnish & Rest',
        duration: '5 mins',
        instruction:
          'Turn off the heat, garnish generously with fresh coriander leaves, and let the curry rest covered for 5–10 minutes so the Chettinad spices settle.',
      },
    ],
    proTips: [
      'A tiny pinch of kalpasi (black stone flower) unlocks that signature Madurai & Karaikudi Chettinad restaurant fragrance.',
    ],
    servingSuggestions: [
      'Serve piping hot with steamed Ponni rice, flaky Bun Parotta, crisp Kal Dosa, or soft Chapati',
    ],
  },

  // =========================================================================
  // 4. PLANT MUTTON DUM BIRYANI (COIMBATORE STYLE)
  // =========================================================================
  {
    slug: 'plant-mutton-dum-biryani',
    title: 'Plant Mutton Dum Biryani (Coimbatore Style)',
    subtitle: 'Rich Shallot, Mint & Whole-Spice Biryani with Sakthi Veg Mutton',
    category: 'cooking',
    protein: 'mutton',
    isFeatured: true,
    badge: 'Bestseller Recipe',
    prepTime: '25 mins',
    cookTime: '35 mins',
    totalTime: '1 hr',
    servings: '4 servings',
    difficulty: 'Medium',
    spiceLevel: 'Spicy',
    image: '/assets/plant-mutton-dum-biryani.png',
    shortTip:
      'Pan-brown Sakthi Veg Mutton with shallots and biryani spices first, then steam on dum with ¾-cooked rice for smoky Kongu flavour.',
    storyIntro:
      'Coimbatore-style mutton biryani is famous for its punch of crushed black pepper, shallots, fresh pudina, and Seeraga Samba rice. With Sakthi Veg Mutton, you skip hours of pressure-cooking and still get succulent, juicy chunks packed with real biryani masala in every bite.',
    matchCodes: ['001'],
    matchKeywords: ['veg mutton'],
    ingredientGroups: [
      {
        groupTitle: 'Main Ingredients & Marinade',
        items: [
          '500 g Sakthi Veg Mutton (thawed 10–15 mins)',
          '2 cups Seeraga Samba or Basmati rice, washed and soaked 25 mins',
          '1/2 cup thick plant-based curd (soy or coconut yogurt)',
          '2 tbsp ginger-garlic paste',
          '1 tsp red chili powder + 1/2 tsp freshly cracked black pepper',
          '1 tsp biryani masala or garam masala',
          '1/2 tsp turmeric powder',
          '1 tbsp lemon juice & salt to taste',
        ],
      },
      {
        groupTitle: 'Whole Spices & Masala Base',
        items: [
          '3 tbsp cold-pressed groundnut oil + 1 tbsp vegan ghee',
          '1 bay leaf, 1 star anise, 1 black cardamom, 4 green cardamoms, 5 cloves, 2-inch cinnamon, 1 tsp fennel seeds',
          '15 small onions (shallots), crushed or 2 large onions thinly sliced',
          '4 green chilies, slit',
          '2 ripe tomatoes, finely chopped',
          '1/2 cup fresh mint (pudina) & 1/2 cup coriander leaves, chopped',
          '3.25 cups warm water (or vegetable stock)',
        ],
      },
    ],
    steps: [
      {
        title: 'Marinate the Veg Mutton',
        duration: '20 mins',
        instruction:
          'Toss thawed Sakthi Veg Mutton chunks with plant curd, 1 tbsp ginger-garlic paste, chili powder, black pepper, turmeric, biryani masala, lemon juice, and salt. Set aside for 20 minutes so the hearty fibers absorb all the spices.',
      },
      {
        title: 'Sizzle Whole Spices & Caramelize Shallots',
        duration: '8 mins',
        instruction:
          'Heat oil and vegan ghee in a heavy pot. Bloom bay leaf, star anise, black & green cardamom, cloves, cinnamon, and fennel seeds for 15 seconds. Add sliced onions/shallots and slit green chilies; sauté until deep golden brown.',
        tip: 'Using a handful of crushed shallots alongside regular onions gives a signature Kongu-style sweetness and richness.',
      },
      {
        title: 'Sauté Ginger-Garlic, Tomatoes & Herbs',
        duration: '6 mins',
        instruction:
          'Stir in the remaining 1 tbsp ginger-garlic paste until raw aroma fades. Add chopped tomatoes, mint, and coriander leaves, cooking until tomatoes mash down and oil glistens along the sides.',
      },
      {
        title: 'Sear the Veg Mutton in Masala',
        duration: '4 mins',
        instruction:
          'Add the marinated Veg Mutton and roast on medium heat for 4 minutes, turning gently so the edges brown slightly and soak up the tomato-mint masala.',
      },
      {
        title: 'Boil Water, Add Rice & Dum Steam',
        duration: '18 mins',
        instruction:
          'Pour in warm water, check salt, and bring to a rolling boil. Gently add the drained soaked rice. Once it bubbles back up, lower heat to minimum, seal tightly with lid, and steam on dum for 15–18 minutes.',
      },
      {
        title: 'Rest & Serve',
        duration: '10 mins',
        instruction:
          'Switch off the flame and rest covered for 10 minutes. Fluff lightly from the bottom and serve piping hot.',
      },
    ],
    proTips: [
      'Browning the Veg Mutton for 3–4 minutes before adding water builds deep roasted flavour and keeps the chunks firm through dum steaming.',
    ],
    servingSuggestions: [
      'Serve alongside smoky Brinjal Dalcha or spicy Onion-Tomato Pachadi',
    ],
  },

  // =========================================================================
  // 5. CHETTINAD VEG MUTTON GRAVY
  // =========================================================================
  {
    slug: 'chettinad-veg-mutton-gravy',
    title: 'Chettinad Veg Mutton Gravy',
    subtitle: 'Aromatic Black Pepper, Fennel & Whole-Spice Plant Mutton Curry',
    category: 'cooking',
    protein: 'mutton',
    badge: 'Spicy Classic',
    prepTime: '15 mins',
    cookTime: '25 mins',
    totalTime: '40 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/dish-mock-meat-curry.jpg',
    shortTip:
      'Skip the 5 pressure cooker whistles—simply sear marinated Veg Mutton on high heat and simmer 12 minutes in pepper-fennel gravy.',
    storyIntro:
      'Classic South Indian mutton gravy normally takes an hour of whistling pressure cookers. With Sakthi Veg Mutton, you get all that bold Chettinad flavour—crushed pepper, warm cloves, sweet fennel, and golden onions—in under 40 minutes, with rich plant-protein bites that stay succulent to the last spoonful.',
    matchCodes: ['001'],
    matchKeywords: ['veg mutton'],
    ingredientGroups: [
      {
        groupTitle: 'Marinade',
        items: [
          '500 g Sakthi Veg Mutton (thawed 10 mins)',
          '1/2 tsp turmeric powder',
          '1/2 tsp red chili powder & pinch of salt',
        ],
      },
      {
        groupTitle: 'Gravy Ingredients',
        items: [
          '3 tbsp gingelly or peanut oil',
          '1 tsp fennel seeds, 2 cloves, 2 cardamoms & 1-inch cinnamon stick',
          '2 large onions, finely sliced & 1 sprig curry leaves',
          '1½ tbsp ginger-garlic paste & 2 green chilies, slit',
          '2 medium tomatoes, finely chopped',
          '1 tsp red chili powder, 1½ tsp coriander powder, 1 tsp garam masala & 1/2 tsp cracked black pepper',
          '1½ to 2 cups hot water & fresh coriander leaves',
        ],
      },
    ],
    steps: [
      {
        title: 'Thaw & Lightly Marinate Veg Mutton',
        duration: '15 mins',
        instruction:
          'Gently pat thawed Sakthi Veg Mutton chunks dry so the spices grip evenly, then rub them with turmeric powder, 1/2 tsp red chili powder, and a pinch of salt. Let them rest for 15 minutes while you calmly prep your onions and tomatoes.',
      },
      {
        title: 'Temper Whole Chettinad Spices',
        duration: '2 mins',
        instruction:
          'Warm cold-pressed gingelly or peanut oil in a heavy pan over medium flame. Drop in fennel seeds, cloves, green cardamoms, and cinnamon stick, giving them 30 seconds until they pop gently and your kitchen fills with warm whole-spice aroma.',
      },
      {
        title: 'Caramelize Onions & Cook Ginger-Garlic',
        duration: '6 mins',
        instruction:
          'Add finely sliced onions and curry leaves, sautéing steadily until deep golden brown—do not rush this step, as browned onions give gravy its deep richness. Stir in ginger-garlic paste and slit green chilies for 1–2 minutes until the raw aroma vanishes cleanly.',
      },
      {
        title: 'Sauté Tomatoes & Roast Spice Powders',
        duration: '5 mins',
        instruction:
          'Toss in chopped tomatoes and cook until completely soft, pulpy, and oil separates slightly along the edges. Turn the heat down to low and stir in 1 tsp red chili powder, coriander powder, garam masala, and cracked black pepper for 1–2 minutes so the spices bloom without scorching.',
      },
      {
        title: 'Sear the Marinated Veg Mutton Chunks',
        duration: '4 mins',
        instruction:
          'Slide in the marinated Veg Mutton and toss briskly on medium-high flame for 4 minutes. Watch as each piece gets lovingly coated in that dark roasted masala paste and takes on a rich colour.',
      },
      {
        title: 'Simmer Until Glossy & Garnish',
        duration: '10 mins',
        instruction:
          'Pour in 1½ to 2 cups hot water, stir gently from the bottom, cover with a lid, and let it simmer quietly on low heat for 10 minutes until velvety and glossy. Scatter fresh chopped coriander leaves on top and serve steaming hot.',
      },
    ],
    proTips: [
      'Using hot water instead of cold water keeps the oil separated nicely and preserves the tender plant-meat bite.',
    ],
    servingSuggestions: [
      'Delicious with steamed rice, kuska, idli, kal dosa, wheat parotta, or crispy appam',
    ],
  },

  // =========================================================================
  // 6. SOUTH INDIAN VEG MEEN KULAMBU (VEGAN FISH CURRY)
  // =========================================================================
  {
    slug: 'south-indian-veg-meen-kulambu',
    title: 'South Indian Veg Meen Kulambu (Vegan Fish Curry)',
    subtitle: 'Tangy Tamarind, Shallot & Fenugreek Curry with Sakthi Kulambu Fish',
    category: 'cooking',
    protein: 'fish',
    badge: 'Coastal Special',
    prepTime: '15 mins',
    cookTime: '20 mins',
    totalTime: '35 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image:
      'https://res.cloudinary.com/q4rjd6rf/image/upload/f_auto,q_auto:good/v1/sakthi-frozen-foods/products/brwtijhkftx8huprgwwr?_a=BAMAROGo0',
    shortTip:
      'Simmer the tangy tamarind-shallot kulambu first, then gently slide in Sakthi Veg Kulambu Fish for the final 6 minutes so pieces stay intact.',
    storyIntro:
      'We crafted Sakthi Veg Kulambu Fish specifically to survive bubbling tamarind gravies without crumbling! With roasted fenugreek, garlic cloves, shallots, and tangy tamarind, this curry tastes even better a few hours later when every slice has soaked up the coastal spices.',
    matchCodes: ['007', '003', '015'],
    matchKeywords: ['kulambu fish', 'veg fish'],
    ingredientGroups: [
      {
        groupTitle: 'Fish & Tamarind Base',
        items: [
          '500 g Sakthi Veg Kulambu Fish (or Veg Fish 500g retail pack, thawed 10 mins)',
          '1 lemon-sized ball tamarind soaked in 1½ cups warm water (extract thick juice)',
          '3 tbsp sesame (gingelly) oil',
          '1/2 tsp mustard seeds & 1/2 tsp fenugreek seeds (vendhayam)',
          '1/2 tsp cumin seeds & 2 sprigs fresh curry leaves',
        ],
      },
      {
        groupTitle: 'Aromatics & Spice Powders',
        items: [
          '15–20 shallots (small onions), peeled & halved + 10 garlic cloves',
          '2 medium ripe tomatoes, finely chopped or pureed',
          '1/2 tsp turmeric powder',
          '1½ tbsp Kashmiri red chili powder (or kulambu milagai thool)',
          '2 tbsp coriander powder & salt to taste',
        ],
      },
    ],
    steps: [
      {
        title: 'Prep Tamarind Extract & Aromatics',
        duration: '5 mins',
        instruction:
          'Squeeze the soaked tamarind thoroughly in 1½ cups warm water and strain out the pulp so you are left with smooth, tangy tamarind extract. Halve peeled shallots, peel whole garlic cloves, and keep your thawed Sakthi Veg Kulambu Fish ready beside the stove.',
      },
      {
        title: 'Temper Mustard, Fenugreek & Curry Leaves',
        duration: '2 mins',
        instruction:
          'Warm sesame (gingelly) oil in a clay pot (manchatti) or wide pan over medium-low heat. Crackle mustard seeds, fenugreek seeds (vendhayam), cumin seeds, and fresh curry leaves—keep flame gentle so fenugreek turns golden and fragrant, never bitter.',
      },
      {
        title: 'Sauté Shallots, Garlic & Tomatoes',
        duration: '6 mins',
        instruction:
          'Toss in whole garlic cloves and halved shallots; sauté patiently until sweet, glossy, and lightly golden around the edges. Stir in chopped/pureed tomatoes and cook until completely soft and oil starts gleaming on the surface.',
      },
      {
        title: 'Bloom Kulambu Spice Powders',
        duration: '2 mins',
        instruction:
          'Turn the flame low so dry powders never burn, then stir in turmeric powder, Kashmiri red chili powder (or kulambu milagai thool), and coriander powder. Stir gently for a minute in the oil until deeply fragrant.',
      },
      {
        title: 'Simmer Tamarind Gravy First',
        duration: '8 mins',
        instruction:
          'Pour in the strained tamarind extract, 1/2 cup water, and salt to taste. Bring to a lively boil and let it simmer uncovered for 7–8 minutes until the sharp raw tamarind smell mellows cleanly and rich sesame oil rises to the top.',
        tip: 'Always let the tamarind gravy finish boiling BEFORE adding vegan fish pieces so the slices stay perfectly firm.',
      },
      {
        title: 'Gently Slide in Veg Fish & Rest',
        duration: '6 mins',
        instruction:
          'Gently lay thawed Sakthi Veg Kulambu Fish slices into the simmering gravy in one even layer. Swirl the pot softly by holding its handles instead of poking with a spoon, cover, and simmer on low heat for 6 minutes. Let the pot rest 15 minutes off heat so flavors settle deep inside.',
      },
    ],
    proTips: [
      'Swirling the pan by its handles instead of stirring with a metal spoon keeps every vegan fish slice neat and whole.',
    ],
    servingSuggestions: [
      'Serve warm with steamed rice, idli, soft kal dosa, or ragi kali',
    ],
  },

  // =========================================================================
  // 7. SOUTH INDIAN VEG PRAWN KULAMBU (ERAL KUZHAMBU)
  // =========================================================================
  {
    slug: 'south-indian-veg-prawn-kulambu',
    title: 'South Indian Veg Prawn Kulambu (Eral Kuzhambu)',
    subtitle: 'Creamy Coconut, Tomato & Black Pepper Vegan Prawn Curry',
    category: 'cooking',
    protein: 'prawn',
    prepTime: '10 mins',
    cookTime: '20 mins',
    totalTime: '30 mins',
    servings: '3–4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Medium',
    image:
      'https://res.cloudinary.com/q4rjd6rf/image/upload/f_auto,q_auto:good/v1/sakthi-frozen-foods/products/zsrkk7gkf6oa35beuvbe?_a=BAMAROGo0',
    shortTip:
      'No deveining needed! Sauté Sakthi Veg Prawns briefly with shallots and tomato, then finish in freshly ground coconut-pepper paste.',
    storyIntro:
      'Zero cleaning, zero peeling, and 100% pure plant-based convenience. This velvety Eral Kuzhambu pairs sweet shallots and aromatic cloves with a smooth tomato-coconut-peppercorn paste that clings to every juicy Sakthi Veg Prawn.',
    matchCodes: ['004'],
    matchKeywords: ['veg prawn'],
    ingredientGroups: [
      {
        groupTitle: 'Main Ingredients',
        items: [
          '400–500 g Sakthi Veg Prawns (thawed 8–10 mins)',
          '10 shallots (small onions), thinly sliced',
          '1 medium tomato, finely chopped',
          '1 tsp ginger-garlic paste',
          '1/2 tsp turmeric powder, 1 tsp red chili powder & 2 tsp coriander powder',
          '2 tbsp cooking oil',
          '1 sprig curry leaves, 1 tsp fennel seeds, 2 cloves & 1/4-inch cinnamon stick',
          'Salt & chopped coriander leaves to taste',
        ],
      },
      {
        groupTitle: 'Fresh Coconut Masala Paste (Grind Smooth)',
        items: [
          '1/4 cup fresh grated coconut',
          '1 small ripe tomato',
          '1 tsp whole black peppercorns',
        ],
      },
    ],
    steps: [
      {
        title: 'Grind Fresh Coconut-Tomato-Pepper Paste',
        duration: '3 mins',
        instruction:
          'Blend fresh grated coconut, 1 small ripe tomato, and whole black peppercorns with 2–3 tbsp water until completely smooth and creamy. Set aside.',
      },
      {
        title: 'Temper Whole Spices & Sauté Shallots',
        duration: '5 mins',
        instruction:
          'Heat oil in a kadai over medium flame. Add fennel seeds, cloves, cinnamon stick, and curry leaves. Toss in thinly sliced shallots and sauté until translucent, then cook ginger-garlic paste for 1 minute.',
      },
      {
        title: 'Cook Chopped Tomato Base',
        duration: '4 mins',
        instruction:
          'Add finely chopped tomato and a pinch of salt. Sauté for 3–4 minutes until soft, pulpy, and oil separates cleanly around the edges.',
      },
      {
        title: 'Glaze Veg Prawns with Spice Powders',
        duration: '3 mins',
        instruction:
          'Add thawed Sakthi Veg Prawns along with turmeric, red chili powder, and coriander powder. Toss gently for 2–3 minutes so spices glaze every prawn cleanly.',
      },
      {
        title: 'Simmer Gently to Infuse Flavors',
        duration: '3 mins',
        instruction:
          'Pour in 1/4 to 1/2 cup warm water, stir gently, and simmer on low-medium flame for 3 minutes so the spices soak right into the plant prawns.',
      },
      {
        title: 'Finish with Ground Coconut Paste',
        duration: '5 mins',
        instruction:
          'Stir in the smooth coconut-pepper paste, check salt, and simmer gently for 4–5 minutes until thick, velvety, and aromatic. Garnish with chopped coriander leaves and serve hot.',
      },
    ],
    proTips: [
      'Grinding a fresh tomato directly with the coconut and pepper gives this kuzhambu a bright, velvety body without heaviness.',
    ],
    servingSuggestions: [
      'Serve hot over steamed rice, lacy appam, soft idiyappam, or crisp dosa',
    ],
  },

  // =========================================================================
  // 8. SOUTH INDIAN VEG LIVER PEPPER MASALA
  // =========================================================================
  {
    slug: 'south-indian-veg-liver-masala',
    title: 'South Indian Veg Liver Pepper Masala',
    subtitle: 'Rich Shallot, Fennel & Cracked Black Pepper Semi-Gravy',
    category: 'cooking',
    protein: 'liver',
    badge: 'Protein Rich',
    prepTime: '10 mins',
    cookTime: '15 mins',
    totalTime: '25 mins',
    servings: '3–4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image:
      'https://res.cloudinary.com/q4rjd6rf/image/upload/f_auto,q_auto:good/v1/sakthi-frozen-foods/products/yyqtudool7vrsi2nnvgr?_a=BAMAROGo0',
    shortTip:
      'Sakthi Veg Liver is already mildly seasoned—cook quickly on medium flame with caramelized shallots, curry leaves, and fresh pepper.',
    storyIntro:
      'Craving traditional South Indian pepper liver masala without the cholesterol? Sakthi Veg Liver comes lightly seasoned and tender right out of the freezer. Just 15 minutes in a hot pan with shallots, fennel, and crushed black pepper creates a deeply satisfying semi-gravy.',
    matchCodes: ['005'],
    matchKeywords: ['veg liver'],
    ingredientGroups: [
      {
        groupTitle: 'Ingredients',
        items: [
          '500 g Sakthi Veg Liver (thawed 10 mins)',
          '2 tbsp cold-pressed sesame or peanut oil',
          '1 tsp fennel seeds & 2 sprigs curry leaves',
          '15 shallots (or 2 medium onions), finely chopped',
          '1 tbsp ginger-garlic paste & 2 green chilies, slit',
          '1 medium tomato, finely chopped',
          '1/2 tsp turmeric powder, 1 tsp coriander powder & 1/2 tsp garam masala',
          '1½ tsp freshly ground black pepper (adjust to heat)',
          '1/2 cup warm water, salt to taste & fresh coriander',
        ],
      },
    ],
    steps: [
      {
        title: 'Thaw Veg Liver & Prep Aromatics',
        duration: '4 mins',
        instruction:
          'Thaw Sakthi Veg Liver for 10 minutes and pat gently dry (it comes mildly seasoned). Finely chop shallots, tomato, green chilies, and freshly grind black peppercorns.',
      },
      {
        title: 'Temper Fennel Seeds & Curry Leaves',
        duration: '2 mins',
        instruction:
          'Heat cold-pressed sesame or peanut oil in a wide pan over medium flame. Drop in fennel seeds and fresh curry leaves and let them crackle briskly.',
      },
      {
        title: 'Caramelize Shallots & Ginger-Garlic',
        duration: '5 mins',
        instruction:
          'Add finely chopped shallots and slit green chilies; sauté until golden-brown. Stir in ginger-garlic paste and cook for 1 minute until the raw smell disappears.',
      },
      {
        title: 'Build the Tomato & Spice Base',
        duration: '4 mins',
        instruction:
          'Add chopped tomato and sauté until soft and mushy. Stir in turmeric powder, coriander powder, and garam masala, cooking 1 minute until oil surfaces.',
      },
      {
        title: 'Sear & Simmer Veg Liver in Semi-Gravy',
        duration: '5 mins',
        instruction:
          'Add Sakthi Veg Liver pieces and toss well on medium heat for 2–3 minutes. Splash in 1/2 cup warm water, cover, and cook 3 minutes until glossy and heated through.',
      },
      {
        title: 'Finish with Fresh Cracked Black Pepper',
        duration: '2 mins',
        instruction:
          'Uncover and cook briefly until masala clings nicely. Taste first before adjusting salt, finish generously with freshly ground black pepper and chopped coriander, and serve hot.',
      },
    ],
    proTips: [
      'Taste before adding extra salt since Sakthi Veg Liver is already lightly seasoned.',
    ],
    servingSuggestions: [
      'Fantastic alongside rasam rice, curd rice, crisp parotta, or rolled inside hot chapatis',
    ],
  },

  // =========================================================================
  // 9. SOUTH INDIAN VEG PEPPER CHICKEN
  // =========================================================================
  {
    slug: 'south-indian-vegan-pepper-chicken',
    title: 'South Indian Veg Pepper Chicken',
    subtitle: 'Spicy, Aromatic Black Pepper, Fennel & Curry Leaf Kadai Roast',
    category: 'fry',
    protein: 'chicken',
    isFeatured: true,
    badge: 'Pepper Special',
    prepTime: '10 mins',
    cookTime: '22 mins',
    totalTime: '32 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/veg-pepper-chicken.jpg',
    shortTip:
      'Dry-roast whole black peppercorns, fennel, cumin & coriander seeds before grinding, then glaze tender Sakthi Veg Chicken until dry and glossy.',
    storyIntro:
      'South Indian Veg Pepper Chicken is a spicy, aromatic dish made with tender veg chicken, freshly ground black pepper, curry leaves, and whole spices. Using Sakthi 100% Vegan Chicken lets the freshly ground pepper masala cling cleanly in minutes.',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
    ingredientGroups: [
      {
        groupTitle: 'Veg Chicken & Aromatics (Serves 4)',
        items: [
          '500 g Sakthi Veg Chicken (thawed gently for 10 mins)',
          '2–3 tbsp oil',
          '2 medium onions (finely chopped)',
          '1 tomato (finely chopped)',
          '1 tbsp ginger-garlic paste',
          '2–3 green chilies (slit)',
          '2 sprigs curry leaves & fresh coriander leaves for garnish',
          'Optional finishing: 1 tsp lemon juice',
        ],
      },
      {
        groupTitle: 'Whole & Ground Spices',
        items: [
          '1 tbsp black peppercorns',
          '1 tsp fennel seeds',
          '1 tsp cumin seeds',
          '1 tbsp coriander seeds (or 2 tbsp coriander powder)',
          '1/2 tsp turmeric powder & 1/2 tsp garam masala',
          'Salt to taste',
        ],
      },
    ],
    steps: [
      {
        title: 'Roast & Grind Spices',
        duration: '3–4 mins',
        instruction:
          'Dry roast black peppercorns, fennel seeds, cumin seeds, and coriander seeds on low heat for 2–3 minutes until fragrant. Cool and grind into a coarse or fine powder.',
        tip: 'Coarsely crushing the spices gives rustic texture and bright pepper punch.',
      },
      {
        title: 'Sauté Base',
        duration: '6 mins',
        instruction:
          'Heat oil in a kadai or heavy pan. Add chopped onions, curry leaves, and green chilies; sauté until onions turn golden brown.',
      },
      {
        title: 'Add Ginger-Garlic & Tomato',
        duration: '4–5 mins',
        instruction:
          'Stir in ginger-garlic paste and cook for 1–2 minutes until the raw smell fades. Add chopped tomatoes and salt, cooking until soft and mushy.',
      },
      {
        title: 'Cook the Veg Chicken',
        duration: '5 mins',
        instruction:
          'Add turmeric powder and veg chicken pieces. Toss well over medium heat for 5 minutes until the pieces brown lightly and change colour.',
      },
      {
        title: 'Simmer & Dry Out',
        duration: '7–10 mins',
        instruction:
          'Add a splash of water (about 1/4 cup), cover, and cook on low-medium heat for 5–10 minutes until tender. Uncover, stir in the freshly ground pepper masala, garam masala, and optional lemon juice, and cook on medium-high until dry and glossy.',
      },
      {
        title: 'Serve Hot',
        duration: '1 min',
        instruction:
          'Garnish with fresh coriander leaves and serve steaming hot straight from the kadai.',
      },
    ],
    proTips: [
      'Always dry roast the whole peppercorns, fennel, cumin, and coriander on low heat so they never scorch.',
    ],
    servingSuggestions: [
      'Serve hot with steamed rice, rasam, roti, or parotta',
    ],
  },

  // =========================================================================
  // 10. VEG PALLIPALAYAM CHICKEN
  // =========================================================================
  {
    slug: 'veg-pallipalayam-chicken',
    title: 'Veg Pallipalayam Chicken',
    subtitle: 'Dry, Spicy Kongunadu Shallots, Deseeded Chillies & Coconut Slivers Fry',
    category: 'fry',
    protein: 'chicken',
    isFeatured: true,
    badge: 'Kongu Classic',
    prepTime: '15 mins',
    cookTime: '18 mins',
    totalTime: '33 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image:
      'https://res.cloudinary.com/q4rjd6rf/image/upload/f_auto,q_auto:good/v1/sakthi-frozen-foods/products/lvcj7dv7zfopxmdqvluk?_a=BAMAROGo0',
    shortTip:
      'Deseed the dried red chillies so you get gorgeous smoky Kongunadu colour without harsh heat, and finish with crunchy thin fresh coconut slivers.',
    storyIntro:
      'Famous from Erode and Pallipalayam along the Cauvery belt, this dry fry proves you do not need heavy spice powders to create fireworks. Just coarsely pounded shallots, crushed garlic, deseeded red chillies, coconut slivers, and Sakthi Veg Chicken roasted in coconut or gingelly oil.',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
    ingredientGroups: [
      {
        groupTitle: 'Ingredients (Serves 4)',
        items: [
          '500 g Sakthi Veg Chicken (thawed 10 mins)',
          '15–20 shallots / small onions (about 150 g), coarsely pounded or sliced',
          '8–10 garlic cloves, coarsely pounded or crushed',
          '10–15 dried red chillies, deseeded and cut or slit',
          '1/4 cup fresh coconut, thinly sliced into crisp slivers',
          '2 sprigs fresh curry leaves',
          '2–3 tbsp coconut oil or gingelly (sesame) oil',
          '1/2 to 1 tsp turmeric powder',
          '1/2 cup water & salt to taste',
        ],
      },
    ],
    steps: [
      {
        title: 'Prep the Base',
        duration: '5 mins',
        instruction:
          'Coarsely pound or grind the shallots and garlic without water so they stay textured. Deseed the dried red chillies and slice the fresh coconut into thin slivers.',
        tip: 'Removing the chilli seeds gives deep red colour and gentle warmth instead of overpowering heat.',
      },
      {
        title: 'Temper Chillies & Curry Leaves',
        duration: '2 mins',
        instruction:
          'Heat coconut or gingelly oil in a heavy pan or kadai on medium-low heat. Add the deseeded dry red chillies and curry leaves; sauté briefly without burning the chillies.',
      },
      {
        title: 'Sauté Pounded Shallots & Garlic',
        duration: '3 mins',
        instruction:
          'Add the pounded shallots and garlic. Fry for 2–3 minutes until soft and the raw smell fades, then stir in turmeric powder.',
      },
      {
        title: 'Cook the Veg Chicken',
        duration: '8 mins',
        instruction:
          'Add the thawed Sakthi Veg Chicken and salt, tossing well so the golden onion-chilli base coats every piece. Add up to 1/2 cup water if needed, cover, and cook on low to medium heat for 6–8 minutes until tender and infused.',
      },
      {
        title: 'Add Coconut Slivers & Dry-Roast',
        duration: '5 mins',
        instruction:
          'Stir in the sliced fresh coconut slivers. Cook uncovered on low flame, stirring occasionally, until all excess moisture evaporates and the Veg Chicken turns dry, nutty, and well-roasted.',
      },
      {
        title: 'Serve Hot',
        duration: '1 min',
        instruction:
          'Garnish with extra crisp curry leaves or chopped coriander if desired and serve hot.',
      },
    ],
    proTips: [
      'Pounding shallots and garlic in a mortar-pestle releases sweet juices that glaze the pieces evenly.',
    ],
    servingSuggestions: [
      'Unbeatable alongside cool Curd Rice, Rasam Rice, or hot Biryani',
    ],
  },

  // =========================================================================
  // 11. VEG CHICKEN CHINTHAMANI
  // =========================================================================
  {
    slug: 'veg-chicken-chinthamani',
    title: 'Veg Chicken Chinthamani',
    subtitle: 'Rustic Kongunadu Sesame Oil, Shallot & Red Chilli Dry Fry',
    category: 'fry',
    protein: 'chicken',
    badge: 'Rustic Tamil Fry',
    prepTime: '10 mins',
    cookTime: '18 mins',
    totalTime: '28 mins',
    servings: '3 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/veg-chicken-chinthamani.jpg',
    shortTip:
      'Only 5 simple pantry ingredients—gingelly oil, shallots, deseeded red chillies, curry leaves & turmeric—slow-roasted dry until crisp-edged.',
    storyIntro:
      'Born in Coimbatore’s Chinniampalayam kitchens, Chicken Chinthamani is pure rustic magic: no tomatoes, no ginger-garlic, no heavy garam masala—just sweet shallots, sesame oil, deseeded dried red chillies, turmeric, and fresh curry leaves clinging tight to Sakthi Veg Chicken.',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
    ingredientGroups: [
      {
        groupTitle: 'Ingredients (Serves 3)',
        items: [
          '500 g Sakthi Veg Chicken (thawed 10 mins)',
          '1 cup (about 150–200 g) shallots (small onions), peeled and roughly chopped or halved',
          '10–12 dried red chillies (deseeded to control heat, or kept slit for extra spice)',
          '3 tbsp gingelly (sesame) oil',
          '1/2 tsp turmeric powder',
          '1 tsp salt (or to taste)',
          '3–4 sprigs fresh curry leaves',
          '1/4 cup water (optional, to help spices cling)',
          'Optional: 1/4 cup fresh grated or thinly sliced coconut (added at the end)',
        ],
      },
    ],
    steps: [
      {
        title: 'Temper Chillies & Curry Leaves in Sesame Oil',
        duration: '2 mins',
        instruction:
          'Heat gingelly (sesame) oil in a kadai or heavy pan over medium heat. Add the dried red chillies and curry leaves, sautéing briefly until fragrant without burning the chillies.',
      },
      {
        title: 'Sauté Shallots Until Golden',
        duration: '5 mins',
        instruction:
          'Add the halved/chopped shallots and salt. Sauté patiently until the shallots turn soft and lightly browned.',
      },
      {
        title: 'Coat Veg Chicken & Turmeric',
        duration: '3 mins',
        instruction:
          'Stir in the turmeric powder and thawed Sakthi Veg Chicken pieces. Toss thoroughly so every piece is coated in golden oil and chilli aroma.',
      },
      {
        title: 'Slow Cook & Dry Roast',
        duration: '8–10 mins',
        instruction:
          'Add up to 1/4 cup water if needed, cover with a lid, and cook on low to medium flame for 6–8 minutes until heated through and tender, stirring occasionally. Then remove the lid and roast on low heat until excess moisture evaporates and the masala clings tightly to the Veg Chicken.',
        tip: 'Because Sakthi Veg Chicken is already tender, an 8–10 minute slow roast gives the best chewy-crisp bite without overcooking.',
      },
      {
        title: 'Optional Coconut & Curry Leaf Finish',
        duration: '1 min',
        instruction:
          'Toss in optional fresh grated or sliced coconut and an extra handful of fresh curry leaves for a minute, then turn off the heat and serve hot.',
      },
    ],
    proTips: [
      'Never skip genuine cold-pressed gingelly (sesame) oil—it defines Chinthamani’s signature nutty aroma.',
    ],
    servingSuggestions: [
      'Serve hot with steamed white rice, fluffy idli, crisp dosa, or warm chapati',
    ],
  },

  // =========================================================================
  // 12. CRISPY VEG CHICKEN 65 (100% EGGLESS & VEGAN)
  // =========================================================================
  {
    slug: 'crispy-veg-chicken-65',
    title: 'Crispy Veg Chicken 65 (100% Eggless & Vegan)',
    subtitle: 'Shatteringly Crisp Masala Bites Tossed with Garlic & Curry Leaves',
    category: 'fry',
    protein: 'chicken',
    isFeatured: true,
    badge: '100% Eggless',
    prepTime: '25 mins',
    cookTime: '15 mins',
    totalTime: '40 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/veg-chicken-65.jpg',
    shortTip:
      '100% egg-free crunch! Coat marinated Sakthi Veg Chicken in cornstarch + rice flour + plant curd, fry golden, and toss in garlic-curry-leaf tempering.',
    storyIntro:
      'Everyone loves hot Chicken 65—and you definitely do not need egg white to get a light, crunchy crust! Rice flour mixed with cornstarch and a spoonful of thick plant yogurt creates an airy, blistered crispness around tender Sakthi Veg Chicken chunks before a fiery garlic & curry leaf tempering.',
    matchCodes: ['002'],
    matchKeywords: ['veg chicken'],
    ingredientGroups: [
      {
        groupTitle: 'Marinade (100% Vegan)',
        items: [
          '500 g Sakthi Veg Chicken (thawed 10 mins, cut into 1-inch bite pieces)',
          '1 tbsp ginger-garlic paste',
          '1 tsp spicy red chili powder + 1 tsp Kashmiri red chili powder (for vibrant natural red colour)',
          '1/4 tsp turmeric powder & 3/4 tsp garam masala',
          '1 tbsp fresh lemon juice',
          '2 tbsp thick plain soy or coconut curd (replaces dairy yogurt)',
          'Salt to taste & finely chopped curry leaves',
        ],
      },
      {
        groupTitle: 'Eggless Crispy Coating',
        items: [
          '2½ tbsp cornstarch (corn flour)',
          '1½ tbsp fine rice flour (secret to long-lasting crispness)',
          '1–2 tbsp water only if needed to form a clinging paste',
        ],
      },
      {
        groupTitle: 'Sizzling Tempering',
        items: [
          '1½ tbsp oil + 1 tbsp finely chopped garlic',
          '2 sprigs fresh curry leaves & 2 green chilies, slit',
          '1/2 tsp Kashmiri chili powder, pinch of sugar & 1 tsp lemon juice',
        ],
      },
    ],
    steps: [
      {
        title: 'Marinate the Veg Chicken Bites',
        duration: '20 mins',
        instruction:
          'Mix thawed Veg Chicken pieces with ginger-garlic paste, both chili powders, turmeric, garam masala, lemon juice, thick plant curd, chopped curry leaves, and salt. Rest 20 minutes so the spice paste settles deep into the texture.',
      },
      {
        title: 'Dust with Cornstarch & Rice Flour',
        duration: '2 mins',
        instruction:
          'Right before frying, sprinkle cornstarch and fine rice flour over the marinated pieces and toss until every bite has a thick, tacky coating (add just a few drops of water if dry—never make it watery).',
        tip: 'Rice flour keeps Vegan Chicken 65 crispy even 30 minutes after frying—no egg white required!',
      },
      {
        title: 'Heat Oil to Frying Temperature',
        duration: '3 mins',
        instruction:
          'Heat oil in a deep kadai to medium-hot (175°C). If using an Air Fryer, preheat to 190°C and lightly oil-spray the basket.',
      },
      {
        title: 'Fry (or Air-Fry) Until Golden & Crisp',
        duration: '7 mins',
        instruction:
          'Drop pieces carefully in uncrowded batches and deep-fry 3–4 minutes until crisp and deep crimson-brown; drain on paper towels. (Air Fryer: brush oil lightly and cook 10–12 minutes at 190°C, shaking halfway).',
      },
      {
        title: 'Prepare Garlic & Curry Leaf Tempering',
        duration: '2 mins',
        instruction:
          'In a separate wok, heat 1½ tbsp oil. Sauté finely chopped garlic, curry leaves, and slit green chilies until fragrant and crisp. Lower flame and stir in 1/2 tsp Kashmiri chili powder, pinch of sugar, and 1 tbsp water.',
      },
      {
        title: 'Toss Crispy Bites, Squeeze Lemon & Serve',
        duration: '1 min',
        instruction:
          'Toss the crispy hot Veg Chicken 65 into the bubbling tempering for 20–30 seconds just to glaze evenly. Finish with 1 tsp fresh lemon juice and serve piping hot with onion rings!',
      },
    ],
    proTips: [
      'Avoid overcrowding the frying pan so oil temperature stays crisp and pieces do not steam.',
    ],
    servingSuggestions: [
      'Serve piping hot topped with crispy curry leaves, onion rings, and lemon wedges',
    ],
  },

  // =========================================================================
  // 13. KONGU VEG MUTTON PEPPER CHUKKA (DRY SUKKA)
  // =========================================================================
  {
    slug: 'veg-mutton-pepper-chukka',
    title: 'Kongu Veg Mutton Pepper Chukka (Sukka)',
    subtitle: 'Smoky Iron-Kadai Black Pepper, Shallot & Curry Leaf Roast',
    category: 'fry',
    protein: 'mutton',
    isFeatured: true,
    badge: 'Customer Favorite',
    prepTime: '15 mins',
    cookTime: '20 mins',
    totalTime: '35 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/veg-mutton-chukka.jpg',
    shortTip:
      'Skip pressure-cooking! Roast thawed Sakthi Veg Mutton in gingelly oil with shallots, curry leaves, freshly pounded pepper, and finish with lemon.',
    storyIntro:
      'A true Kongu favourite straight from Coimbatore kitchens. Traditional mutton chukka takes ages to tenderize, but Sakthi Veg Mutton roasts up crisp on the outside and tender inside in just 20 minutes—soaked with roasted shallots, crackling curry leaves, and bold black pepper.',
    matchCodes: ['001'],
    matchKeywords: ['veg mutton'],
    ingredientGroups: [
      {
        groupTitle: 'Main Ingredients',
        items: [
          '500 g Sakthi Veg Mutton (thawed 10 mins & patted dry)',
          '2–3 tbsp gingelly (sesame) oil or vegan ghee',
          '15–20 shallots (or 2 medium onions), thinly sliced',
          '2 tbsp ginger-garlic paste',
          '2 green chilies, slit & 2 sprigs fresh curry leaves',
          '1/2 tsp turmeric powder',
          '1 tsp Kashmiri red chili powder & 1 tsp coriander powder',
          '1½ tsp freshly crushed black pepper & 1/2 tsp garam masala',
          '1/2 cup water, salt to taste, lemon wedge & fresh coriander',
        ],
      },
      {
        groupTitle: 'Optional Freshly Roasted Chukka Spice Mix',
        items: [
          '1 tbsp coriander seeds, 1/2 tsp cumin seeds & 1/2 tsp fennel seeds',
          '2 cloves, 1 small cinnamon stick, 2 cardamoms & 4 dried red chilies',
          '2 tbsp grated fresh coconut (dry roasted & ground with spices)',
        ],
      },
    ],
    steps: [
      {
        title: 'Quick-Marinate the Veg Mutton',
        duration: '10 mins',
        instruction:
          'Toss thawed Veg Mutton chunks with turmeric, half the ginger-garlic paste, and a pinch of salt for 10 minutes while you slice the shallots.',
      },
      {
        title: 'Prepare Optional Roasted Masala (Or Use Spice Powders)',
        duration: '4 mins',
        instruction:
          'For extra Kongu depth, dry-toast coriander, cumin, fennel, cloves, cinnamon, cardamom, dried chilies, and grated coconut for 2 minutes until fragrant, then blitz into a coarse powder.',
      },
      {
        title: 'Roast Shallots & Curry Leaves',
        duration: '6 mins',
        instruction:
          'Heat gingelly oil in a heavy iron kadai or wide skillet. Drop in curry leaves, green chilies, and sliced shallots; sauté until deeply golden. Add the remaining ginger-garlic paste and stir for 1 minute.',
      },
      {
        title: 'Pan-Roast Veg Mutton Until Crisp & Dark',
        duration: '8 mins',
        instruction:
          'Add the marinated Veg Mutton and sear on medium-high heat for 3 minutes. Mix in chili powder, coriander powder, garam masala, and your ground chukka spice mix with a splash (1/2 cup) of water so the spices cling tightly to every piece.',
        tip: 'Keep tossing on medium heat for the last 4–5 minutes until moisture evaporates and the outer edges turn dark, smoky, and slightly crisp.',
      },
      {
        title: 'Cracked Pepper & Lemon Finish',
        duration: '2 mins',
        instruction:
          'Turn heat to low, shower in freshly crushed black pepper and chopped coriander leaves, toss once, and finish with a bright squeeze of fresh lemon juice right off the stove.',
      },
    ],
    proTips: [
      'A cast-iron skillet or heavy kadai gives that authentic roasted restaurant char without needing deep-frying.',
    ],
    servingSuggestions: [
      'Ideal side for Biryani, Rasam Rice, Curd Rice, or flaky Madurai Parotta',
    ],
  },

  // =========================================================================
  // 14. CHENNAI-STYLE VEG VANJARAM TAWA FISH FRY
  // =========================================================================
  {
    slug: 'veg-vanjaram-tawa-fish-fry',
    title: 'Chennai-Style Veg Vanjaram Tawa Fish Fry',
    subtitle: 'Crisp Masala-Crusted Plant Kingfish Steaks Seared on Cast-Iron Tawa',
    category: 'fry',
    protein: 'fish',
    isFeatured: true,
    badge: 'Tawa Special',
    prepTime: '20 mins',
    cookTime: '12 mins',
    totalTime: '32 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/veg-fish-tawa-fry.jpg',
    shortTip:
      'Use a spoonful of rice flour + cornstarch in the chili-fennel marinade so the masala sticks firmly to the tawa without slipping off.',
    storyIntro:
      'Sakthi Veg Vanjaram Fish steaks are shaped like real kingfish cuts and sear beautifully on a hot cast-iron tawa. With Kashmiri chili, fennel, crushed garlic, curry leaves, and fresh lemon, you get crisp golden spice crusts and tender flaky bites—100% plant-based and zero bones.',
    matchCodes: ['006', '003', '015'],
    matchKeywords: ['vanjaram', 'veg fish'],
    ingredientGroups: [
      {
        groupTitle: 'Marinade & Tawa Fry Ingredients',
        items: [
          '500–600 g Sakthi Veg Vanjaram Fish fillets (or Veg Fish 500g pack, thawed 10 mins)',
          '1½ tbsp Kashmiri red chili powder + 1/2 tsp spicy red chili powder',
          '1/2 tsp turmeric powder & 1 tsp coriander powder',
          '1 tsp fennel powder & 1/2 tsp black pepper powder',
          '1 tbsp fresh ginger-garlic paste',
          '1 tbsp rice flour (or cornstarch) — helps masala cling cleanly',
          '1½ tbsp fresh lemon juice & salt to taste',
          '3 tbsp cold-pressed groundnut or coconut oil for tawa searing',
          '2 sprigs fresh curry leaves & sliced onion rings for garnish',
        ],
      },
    ],
    steps: [
      {
        title: 'Whisk Clinging Fish Fry Masala Paste',
        duration: '5 mins',
        instruction:
          'On a wide flat plate, combine Kashmiri chili powder, spicy chili powder, turmeric, coriander powder, fennel powder, black pepper, ginger-garlic paste, rice flour, lemon juice, and salt. Add 1–2 tbsp water just a spoon at a time until it becomes a thick, yogurt-smooth paste—never watery, so it hugs the fillets cleanly.',
      },
      {
        title: 'Coat Both Sides of Veg Vanjaram Fillets',
        duration: '4 mins',
        instruction:
          'Lightly pat thawed Sakthi Veg Vanjaram Fish fillets dry with kitchen paper, then rub your thick red masala evenly over both flat faces and edges so every fillet looks richly coated.',
      },
      {
        title: 'Rest to Bond the Spice Crust',
        duration: '15 mins',
        instruction:
          'Lay the coated fillets flat on a plate and give them 15–20 minutes to rest while you prep sliced onion rings or heat sambar/rasam. That quiet rest helps the rice flour and lemon juice seal the spice masala right onto the fillets.',
        tip: 'Resting allows the rice flour and lemon to bind the spice crust directly onto the fillet surface.',
      },
      {
        title: 'Heat Cast-Iron Tawa & Crackle Curry Leaves',
        duration: '2 mins',
        instruction:
          'Warm 3 tbsp cold-pressed groundnut or coconut oil on a well-seasoned cast-iron tawa over medium flame. Drop fresh curry leaves right onto the warm surface—when they crackle brightly, your oil is infused and ready.',
      },
      {
        title: 'Sear Undisturbed on Both Sides Until Crisp',
        duration: '8 mins',
        instruction:
          'Place each fillet gently over the fragrant curry leaves and resist nudging them for 3–4 minutes so the bottom forms a crisp dark-crimson crust. Slide a wide flat spatula cleanly underneath, flip once, and sear the second side another 3–4 minutes until sizzling.',
      },
      {
        title: 'Finish with Fresh Lemon & Serve on Banana Leaf',
        duration: '2 mins',
        instruction:
          'Lift the sizzling crisp fillets onto a fresh banana leaf with crunchy fried curry leaves and crisp onion rings. Give everything a generous squeeze of fresh lemon juice right before serving hot!',
      },
    ],
    proTips: [
      'Let each side sear for 3 full minutes before flipping—moving too early can tear the spice crust.',
    ],
    servingSuggestions: [
      'Serve crisp on a banana leaf alongside Sambar Rice, Rasam Rice, or Veg Meen Kulambu',
    ],
  },

  // =========================================================================
  // 15. SOUTH INDIAN VEG PRAWN PEPPER FRY (ERAL VARUVAL)
  // =========================================================================
  {
    slug: 'south-indian-veg-prawn-pepper-fry',
    title: 'South Indian Veg Prawn Pepper Fry (Eral Varuval)',
    subtitle: 'Quick Sizzling Pepper, Shallots, Curry Leaves & Coconut Roast',
    category: 'fry',
    protein: 'prawn',
    prepTime: '15 mins',
    cookTime: '12 mins',
    totalTime: '27 mins',
    servings: '3–4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Spicy',
    image: '/assets/recipes/veg-prawn-varuval.jpg',
    shortTip:
      'Skip deveining completely! Flash-roast marinated Veg Prawns for 8–10 minutes with shallots, crisp curry leaves, and coconut slivers.',
    storyIntro:
      'Fast, punchy, and ready in under 30 minutes—our Eral Varuval takes full advantage of Sakthi Veg Prawns being ready straight from the pack. Roasted shallots, toasted coconut bits, crackling curry leaves, and bright lime finish make this an unforgettable starter or rasam-rice companion.',
    matchCodes: ['004'],
    matchKeywords: ['veg prawn'],
    ingredientGroups: [
      {
        groupTitle: 'Ingredients',
        items: [
          '500 g Sakthi Veg Prawns (thawed 8–10 mins)',
          '1 tbsp ginger-garlic paste',
          '1 tsp red chili powder & 1/2 tsp turmeric powder',
          '1 tbsp roasted coriander powder & 1 tsp crushed black pepper',
          'Salt to taste',
          '2–3 tbsp oil (coconut or peanut oil)',
          '1 sprig fresh curry leaves & 2 slit green chilies',
          '10 shallots, thinly sliced & 2 tbsp thin coconut slivers (thengaai pallu)',
          'Fresh coriander & 1/2 lime for finishing',
        ],
      },
    ],
    steps: [
      {
        title: 'Marinate the Veg Prawns (No Deveining Needed)',
        duration: '12 mins',
        instruction:
          'Simply thaw Sakthi Veg Prawns—no cleaning or deveining needed! Toss gently in a bowl with ginger-garlic paste, red chili powder, turmeric, roasted coriander powder, and salt, and let them rest 10–12 minutes while you slice shallots.',
      },
      {
        title: 'Heat Oil & Crackle Curry Leaves',
        duration: '1 min',
        instruction:
          'Warm coconut or peanut oil in a cast-iron skillet over medium flame. Drop in fresh curry leaves and slit green chilies and let them crackle briskly into the hot oil.',
      },
      {
        title: 'Sauté Shallots & Thin Coconut Slivers',
        duration: '4 mins',
        instruction:
          'Toss in thinly sliced shallots and crisp coconut slivers (thengaai pallu). Keep stirring gently for 3–4 minutes until the shallots turn sweet and golden at the edges and the coconut takes on a toasted hue.',
      },
      {
        title: 'Add Marinated Veg Prawns & Sear Gently',
        duration: '2 mins',
        instruction:
          'Slide the marinated Veg Prawns into the fragrant pan and fold gently for 1–2 minutes so every curl gets coated in that hot curry-leaf shallot oil.',
      },
      {
        title: 'Roast Until Glazed & Lightly Crisp',
        duration: '6 mins',
        instruction:
          'Roast over medium heat for 6–7 minutes, tossing occasionally so nothing sticks, until the outer edges turn lightly crisp and the masala forms a rich glossy coat without drying out.',
      },
      {
        title: 'Finish with Black Pepper, Lime & Coriander',
        duration: '1 min',
        instruction:
          'Turn off the flame right away to lock in freshness, shower with freshly cracked black pepper and chopped coriander leaves, squeeze half a juicy lime over top, and serve piping hot!',
      },
    ],
    proTips: [
      'Keep cook time under 10 minutes after adding prawns so they retain their snappy bite.',
    ],
    servingSuggestions: [
      'Serve piping hot with Rasam Rice, Curd Rice, or rolled into warm millet/wheat chapati wraps',
    ],
  },

  // =========================================================================
  // 16. CRISPY VEG CHICKEN NUGGETS & LOLLIPOP PARTY PLATTER
  // =========================================================================
  {
    slug: 'crispy-veg-nuggets-lollipop-platter',
    title: 'Crispy Veg Nuggets & Lollipop Party Platter',
    subtitle: '3 Easy Ways: Air-Fry, Golden Deep-Fry & Spicy Chilli-Garlic Toss',
    category: 'fry',
    protein: 'starters',
    badge: 'Party Starter',
    prepTime: '5 mins',
    cookTime: '10 mins',
    totalTime: '15 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Mild',
    image: '/assets/recipes/veg-starters-platter.jpg',
    shortTip:
      'Cook directly from frozen—no thawing needed! Air-fry at 180°C for 9 mins or fry golden, then optionally toss lollipops in sweet-spicy garlic glaze.',
    storyIntro:
      'Need an instant crowd-pleasing snack for kids, movie nights, or house parties? Sakthi 100% Vegan Chicken Nuggets and Vegan Chicken Lollipops go straight from your freezer to golden perfection in 10 minutes—plus we included an optional restaurant-style Indo-Chinese chilli garlic toss!',
    matchCodes: ['008', '024', '009', '025'],
    matchKeywords: ['nugets', 'nuggets', 'lolipop', 'lollipop'],
    ingredientGroups: [
      {
        groupTitle: 'Base Platter (Cook Straight from Frozen)',
        items: [
          '300 g Sakthi Veg Chicken Nuggets (Retail or 1kg Pack)',
          '300 g Sakthi Veg Chicken Lollipops (Retail or 1kg Pack)',
          'Oil for frying or light oil spray for air-frying',
          'Pinch of chaat masala & chopped fresh coriander',
        ],
      },
      {
        groupTitle: 'Optional Indo-Chinese Chilli-Garlic Toss (For Lollipops)',
        items: [
          '1 tbsp oil, 1 tbsp finely chopped garlic & 1 tsp grated ginger',
          '1 tbsp red chilli sauce, 1 tbsp tomato ketchup & 1 tsp soy sauce',
          '2 tbsp chopped spring onion greens',
        ],
      },
    ],
    steps: [
      {
        title: 'Take Starters Straight From Freezer (Do Not Thaw)',
        duration: '1 min',
        instruction:
          'Keep Sakthi Veg Chicken Nuggets and Veg Chicken Lollipops completely frozen until the moment of cooking so the outer breadcrumb crust stays crunchy and never soggy.',
      },
      {
        title: 'Air-Fry or Deep-Fry Until Golden & Crisp',
        duration: '9 mins',
        instruction:
          'Air Fryer Method: Preheat to 180°C, lightly brush or spray frozen pieces with oil, and air-fry 9–10 minutes (shaking halfway) until golden. Deep-Fry Method: Fry frozen pieces in medium-hot oil (175°C) for 3–4 minutes until crisp and golden; drain on kitchen paper.',
        tip: 'Do NOT thaw nuggets or lollipops before frying—cooking straight from frozen keeps the interior juicy and the crust crisp.',
      },
      {
        title: 'Sauté Garlic & Ginger in Wok (For Lollipops)',
        duration: '1 min',
        instruction:
          'For optional Indo-Chinese glazed lollipops, heat 1 tbsp oil in a wok on high flame. Sauté finely chopped garlic and grated ginger for 20 seconds until fragrant without browning.',
      },
      {
        title: 'Simmer Quick Chilli-Garlic Sauce Glaze',
        duration: '1 min',
        instruction:
          'Lower heat slightly and stir in red chilli sauce, tomato ketchup, soy sauce, and 1 tbsp water, letting it bubble cleanly for 30 seconds.',
      },
      {
        title: 'Toss Crispy Lollipops in Glaze',
        duration: '1 min',
        instruction:
          'Drop hot crispy Veg Lollipops into the bubbling sauce and toss fast for 20–30 seconds just to coat evenly; top with chopped spring onion greens.',
      },
      {
        title: 'Dust Nuggets with Chaat Masala & Serve',
        duration: '1 min',
        instruction:
          'Dust the crispy Veg Nuggets lightly with chaat masala and arrange on a party platter beside the Veg Lollipops with fresh mint-coriander chutney and tomato-garlic dip.',
      },
    ],
    proTips: [
      'A quick 10-second dust of chaat masala while hot makes frozen starters taste freshly chef-made.',
    ],
    servingSuggestions: [
      'Serve with green pudina-coriander chutney, tomato dip, or vegan garlic aioli',
    ],
  },

  // =========================================================================
  // 17. CRISPY VEG CUTLET CHAAT & MUTTON KHEEMA PEPPER TOSS
  // =========================================================================
  {
    slug: 'crispy-veg-cutlet-kheema-ball-platter',
    title: 'Veg Chicken & Mutton Cutlet Chaat + Kheema Pepper Toss',
    subtitle: 'Tawa-Crisped Cutlets & Spicy Curry-Leaf Kheema Balls in 15 Mins',
    category: 'fry',
    protein: 'starters',
    prepTime: '5 mins',
    cookTime: '12 mins',
    totalTime: '17 mins',
    servings: '4 servings',
    difficulty: 'Easy',
    spiceLevel: 'Medium',
    image: '/assets/dish-crispy-cutlets.jpg',
    shortTip:
      'Pan-sear cutlets crisp in 1 tbsp oil for street-style Chaat or burger sliders, and toss crispy Kheema Balls in butter-free garlic-pepper curry leaves.',
    storyIntro:
      'Sakthi Vegan Chicken Cutlets, Vegan Mutton Cutlets, and Vegan Mutton Kheema Balls are the ultimate kitchen shortcut. Turn them into tangy roadside Cutlet Chaat in 10 minutes or toss the Kheema Balls in sizzling black pepper and curry leaves for a mouth-watering starter.',
    matchCodes: ['010', '026', '011', '027', '012', '028'],
    matchKeywords: ['cutlet', 'kheema'],
    ingredientGroups: [
      {
        groupTitle: 'Cutlets & Kheema Balls (Cook from Frozen)',
        items: [
          '300 g Sakthi Veg Chicken Cutlets or Veg Mutton Cutlets',
          '300 g Sakthi Veg Mutton Kheema Balls',
          '2 tbsp cold-pressed oil for shallow frying / pan searing',
        ],
      },
      {
        groupTitle: 'For Street-Style Cutlet Chaat & Pepper Kheema Toss',
        items: [
          '1 small onion, finely diced + 1 small tomato, finely chopped',
          '2 tbsp green mint-coriander chutney + 2 tbsp sweet tamarind-date chutney',
          '1/2 tsp chaat masala, crispy sev & fresh cilantro',
          'For Kheema Balls: 1 tsp crushed black pepper, 1 tsp chopped garlic & 1 sprig curry leaves',
        ],
      },
    ],
    steps: [
      {
        title: 'Pre-Heat Tawa & Cook Directly From Frozen',
        duration: '1 min',
        instruction:
          'Take Sakthi Veg Cutlets and Veg Mutton Kheema Balls straight from the freezer without thawing. Heat 1–2 tbsp cold-pressed oil in a wide non-stick tawa over medium flame.',
      },
      {
        title: 'Pan-Sear Veg Cutlets Until Deep Golden Crisp',
        duration: '6 mins',
        instruction:
          'Lay frozen Veg Chicken or Veg Mutton Cutlets flat on the hot tawa and shallow-fry 3–4 minutes per side until both surfaces turn crisp and golden. Transfer to a paper-lined plate.',
      },
      {
        title: 'Roast or Air-Fry Veg Mutton Kheema Balls',
        duration: '9 mins',
        instruction:
          'Meanwhile, roast frozen Veg Mutton Kheema Balls in 1 tbsp oil turning gently (or air-fry at 180°C for 9 minutes) until evenly browned and crisp all over.',
      },
      {
        title: 'Pepper-Garlic Curry Leaf Toss (For Kheema Balls)',
        duration: '2 mins',
        instruction:
          'In 1 tsp hot oil, pop fresh curry leaves and chopped garlic for 20 seconds, then toss the cooked Veg Mutton Kheema Balls with 1 tsp freshly crushed black pepper and a pinch of chaat masala.',
      },
      {
        title: 'Assemble Street-Style Cutlet Chaat',
        duration: '2 mins',
        instruction:
          'Break or halve the hot crisp Veg Cutlets onto serving plates. Spoon chilled green mint-coriander chutney and sweet tamarind-date chutney generously over them.',
      },
      {
        title: 'Top with Onions, Tomatoes & Sev to Serve',
        duration: '1 min',
        instruction:
          'Scatter diced onion, chopped tomato, chaat masala, fresh cilantro, and crunchy sev over the Cutlet Chaat, serving immediately alongside the hot peppered Kheema Balls.',
      },
    ],
    proTips: [
      'You can also tuck crispy Veg Mutton or Veg Chicken Cutlets into toasted burger buns with lettuce and vegan mayo for quick 10-minute plant burgers!',
    ],
    servingSuggestions: [
      'Serve hot with masala chai, filter coffee, or as a party appetizer platter',
    ],
  },
];

export function getRecipesByCategory(category: RecipeCategoryId): RecipeItem[] {
  return ALL_RECIPES.filter((r) => r.category === category);
}

export function getRecipesByCategoryAndProtein(
  category: RecipeCategoryId,
  protein: RecipeProteinId
): RecipeItem[] {
  return ALL_RECIPES.filter((r) => r.category === category && r.protein === protein);
}

export function getRecipesByProtein(protein: RecipeProteinId): RecipeItem[] {
  return ALL_RECIPES.filter((r) => r.protein === protein);
}

export function getRecipeBySlug(slug: string): RecipeItem | undefined {
  return ALL_RECIPES.find((r) => r.slug === slug);
}

export function getRecipeUrl(recipe: RecipeItem): string {
  return `/recipes/${recipe.category}/${recipe.protein}/${recipe.slug}`;
}

export function getCategoryMeta(category: string): RecipeCategoryMeta | undefined {
  return RECIPE_CATEGORIES.find((c) => c.id === category.toLowerCase());
}

export function getProteinMeta(protein: string): RecipeProteinMeta | undefined {
  return RECIPE_PROTEINS.find((p) => p.id === protein.toLowerCase());
}

export function getProteinsForCategory(category: RecipeCategoryId): RecipeProteinMeta[] {
  const activeProteins = new Set(
    ALL_RECIPES.filter((r) => r.category === category).map((r) => r.protein)
  );
  return RECIPE_PROTEINS.filter((p) => activeProteins.has(p.id));
}
