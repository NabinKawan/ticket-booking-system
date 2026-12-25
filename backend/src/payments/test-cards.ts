export const TEST_CARDS = ['card_ok', 'card_declined'] as const;

export type TestCard = (typeof TEST_CARDS)[number];
