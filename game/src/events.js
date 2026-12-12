// events.js — mystery rooms: small gambles with the tide.
// Each choice mutates the run state G and returns a line for the log/banner.

import { makeCard, randomRelic, RELIC_BY_ID } from './cards.js';

export const EVENTS = [
  {
    id: 'singing-statue',
    title: 'THE SINGING STATUE',
    body: [
      'A keeper of stone, mouth open mid-hymn, holds out a bowl.',
      'The water around it is perfectly still, and perfectly clear.',
      'Something in the bowl catches your lantern light.',
    ],
    choices: [
      {
        label: 'Leave an offering of blood',
        sub: 'Lose 7 HP. Gain a random relic.',
        apply(G) {
          G.hp = Math.max(1, G.hp - 7);
          const relic = randomRelic(G.rng, G.relics);
          if (relic) { G.relics.push(relic.id); return `The statue sings. You gain ${relic.name}.`; }
          G.gold += 60; return 'The statue sings. You gain 60 gold.';
        },
      },
      {
        label: 'Drink from the clear water',
        sub: 'Heal 14 HP.',
        apply(G) { G.hp = Math.min(G.maxHp, G.hp + 14); return 'Cold, sweet, and faintly musical. +14 HP.'; },
      },
      {
        label: 'Walk away',
        sub: 'The hymn follows you a while.',
        apply() { return 'You leave the statue to its song.'; },
      },
    ],
  },
  {
    id: 'tide-gambler',
    title: 'THE TIDE GAMBLER',
    body: [
      'A crab in a waistcoat shuffles three shells on a barrel.',
      '“One hides a pearl, keeper. One hides a debt.',
      'One hides… a lesson.” It clicks its claws, delighted.',
    ],
    choices: [
      {
        label: 'Bet 40 gold on a shell',
        sub: '50%: win 110 gold. 50%: lose your stake.',
        apply(G) {
          if (G.gold < 40) return 'The crab tuts: you cannot cover the bet.';
          G.gold -= 40;
          if (G.rng.chance(0.5)) { G.gold += 110; return 'A pearl the size of a plum! +70 gold net.'; }
          return 'A debt, in tiny handwriting. -40 gold.';
        },
      },
      {
        label: 'Ask for the lesson',
        sub: 'Add a random uncommon card to your deck.',
        apply(G) {
          const card = makeCard(G.rng.pick(['aegis-slam', 'stoke-the-fire', 'riptide', 'iron-keel', 'mirror-tide']));
          G.deck.push(card);
          return '“Never bet against the tide.” A card changes hands.';
        },
      },
      {
        label: 'Decline politely',
        sub: 'The crab bows. Somehow.',
        apply() { return '“Another tide, keeper.”'; },
      },
    ],
  },
  {
    id: 'drowned-library',
    title: 'THE DROWNED LIBRARY',
    body: [
      'Shelves of swollen books lean like a forest after rain.',
      'One volume is dry. Its pages turn themselves, slowly,',
      'as if remembering being read.',
    ],
    choices: [
      {
        label: 'Read the dry book',
        sub: 'Upgrade a random card in your deck.',
        apply(G) {
          const options = G.deck.filter((c) => !c.up);
          if (!options.length) { G.gold += 50; return 'Every page is one you know. +50 gold in the margins.'; }
          const card = G.rng.pick(options);
          card.up = true;
          return 'The words settle into your hands. A card is upgraded.';
        },
      },
      {
        label: 'Tear out a page',
        sub: 'Gain 75 gold. Lose 5 Max HP.',
        apply(G) {
          G.gold += 75;
          G.maxHp = Math.max(30, G.maxHp - 5);
          G.hp = Math.min(G.hp, G.maxHp);
          return 'The page is a deed to somewhere dry. +75 gold.';
        },
      },
      {
        label: 'Close it gently',
        sub: 'Heal 8 HP. Some books deserve rest.',
        apply(G) { G.hp = Math.min(G.maxHp, G.hp + 8); return 'The library sighs, and lets you go. +8 HP.'; },
      },
    ],
  },
  {
    id: 'lantern-shrine',
    title: 'SHRINE OF SMALL FLAMES',
    body: [
      'A hundred tiny lanterns, each lit for someone the tide took.',
      'Yours would fit among them. So would a wish.',
      'The keeper\u2019s flame leans toward the shrine, curious.',
    ],
    choices: [
      {
        label: 'Light a lantern for the lost',
        sub: 'Gain a potion and heal 6 HP.',
        apply(G) {
          G.hp = Math.min(G.maxHp, G.hp + 6);
          if (G.potions.length < 3) G.potions.push(G.rng.pick(['ember-flask', 'guard-draught', 'vigor-tonic', 'mend-elixir']));
          return 'A hundred and one flames. One of them is yours.';
        },
      },
      {
        label: 'Feed your flame instead',
        sub: 'Remove a random starter card from your deck.',
        apply(G) {
          const idx = G.deck.findIndex((c) => ['wick-strike', 'tide-guard'].includes(c.id) && !c.up);
          if (idx >= 0) { G.deck.splice(idx, 1); return 'Your deck burns a little cleaner now.'; }
          G.gold += 45; return 'Nothing left to burn. +45 gold among the offerings.';
        },
      },
      {
        label: 'Bow and move on',
        sub: 'The flames bow back.',
        apply() { return 'You climb on, lighter somehow.'; },
      },
    ],
  },
];

export function describeRelic(id) {
  const relic = RELIC_BY_ID[id];
  return relic ? `${relic.name}: ${relic.text}` : '';
}
