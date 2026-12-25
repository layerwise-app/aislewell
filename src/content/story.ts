import type { PhotoName } from '~/config/photos';

export type StoryPart = {
  when: string;
  title: string;
  text: string[];
  photos: PhotoName[];
};

/** The story, in order. Two photos in a part are set side by side. */
export const story: StoryPart[] = [
  {
    when: 'October 2021',
    title: 'She counted one tree too many',
    text: [
      'Maya came to Fennel Island for a single afternoon. The land trust wanted to know how many of the old pear trees were still alive, and Maya, who looks after orchards for a living, said it would take her four hours. There were 212 trees. At a quarter past five she was standing under number 209, and the last boat was leaving.',
      'Elliot was the deckhand. The passenger log said eleven out and he had ten back, so he held the boat for eleven minutes, which the ferry had not done since 1988. Then he had to let it go. He wrote her name in the log under “Remaining,” where it still is.'
    ],
    photos: ['orchard-tree']
  },
  {
    when: 'The next morning',
    title: 'Pears like doorknobs',
    text: [
      'She was first on the landing, having slept at the inn in her coat, and she handed him a bag of pears by way of apology. They were as hard as doorknobs. He said thank you and tried to eat one in front of her, which she says is when she knew he was either very kind or not very bright.',
      'He lined the rest up along the wheelhouse window. They took nine days to ripen. On the tenth he telephoned the land trust and asked for the woman who counted trees.'
    ],
    photos: ['couple-steps', 'couple-laugh']
  },
  {
    when: 'Winter 2022',
    title: 'The 4:15',
    text: [
      'That winter there were two boats a day. Maya took the morning one out and the 4:15 home, every other Saturday, with pruning saws in a cello case because it was the only thing they fitted in. The regulars assumed she was a musician. By March somebody had asked her to play at a christening.',
      'They pruned all 212 trees. Elliot learned to cut to an outward-facing bud and Maya learned to tie a bowline, badly.'
    ],
    photos: ['couple-walk', 'ferry-1949']
  },
  {
    when: 'October 2023',
    title: 'A house with a view of the timetable',
    text: [
      'They rented the rooms above the old customs house in Tarrow Harbor, where you can see the ferry come in from the bath. Elliot got his captain’s license. Maya grafted the first new trees the orchard had seen in sixty years, from cuttings of the old ones.'
    ],
    photos: ['couple-embrace']
  },
  {
    when: 'November 2025',
    title: 'Under “Remaining”',
    text: [
      'It rained, so they waited in the doorway of the friary with the rest of the harbor. Elliot had the ferry’s passenger log under his coat, the real one, which he was not supposed to remove from the boat. He turned to the page from 2021. Next to her name, in fresh ink, he had written: “For good?”',
      'Maya asked for the pen.'
    ],
    photos: ['couple-doorway', 'couple-ivy']
  }
];
