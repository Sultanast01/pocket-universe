// A hand-written world the server returns in demo mode (no API key), so
// judges can try "Create a new world" even offline. It's written in exactly
// the shape the AI must produce, and goes through the same validator.

export const DEMO_NOTES = `ACC 102 — Week 3: Double entry
Every transaction affects at least two accounts. The accounting equation always holds: Assets = Liabilities + Equity.
Buying stock on credit increases inventory (an asset) and accounts payable (a liability).
Revenue is not profit: profit = revenue − cost of goods sold.
Paying a supplier you owe reduces cash and accounts payable by the same amount; it is not an expense.`;

export const DEMO_WORLD = {
  title: 'Snack Shop World',
  course: 'ACC 102',
  missions: [
    {
      id: 'credit',
      source: 'Buying stock on credit increases inventory (an asset) and accounts payable (a liability).',
      title: 'Buying on credit',
      minutes: 4,
      scenario: { title: 'Your first delivery', villain: 'the supplier', text: 'You run a campus snack shop. A supplier delivers $500 of snacks, and you promise to pay next month. Not a single coin leaves your till.' },
      predict: {
        question: 'What happens to your books today?',
        options: [
          { text: 'Nothing, until you actually pay', short: 'Nothing yet' },
          { text: 'Assets go down by $500', short: 'Assets down' },
          { text: 'Assets and what you owe both go up by $500', short: 'Both up $500' },
          { text: 'Your equity goes up because you own more', short: 'Equity up' },
        ],
        correct: 2,
      },
      reveal: {
        actual: 'Assets +$500 and debts +$500',
        chart: { title: 'Your books, before and after', barLabels: ['Assets', 'Owed', 'Equity'], groups: [{ label: 'Before', tone: 'slow', values: [60, 20, 40] }, { label: 'After', tone: 'good', values: [100, 60, 40] }] },
        takeaway: 'You gained $500 of snacks without paying anything, yet the books still balance. How?',
      },
      teach: {
        question: 'Why did both sides of your books go up?',
        keyIdeas: [
          { id: 'asset-up', label: 'Inventory (an asset) increases', patterns: ['inventor', 'stock', 'asset', 'more snacks'], hint: 'What did you gain when the snacks arrived?' },
          { id: 'liability-up', label: 'Accounts payable (a liability) increases', patterns: ['payable', 'liabilit', 'owe', 'debt'], hint: 'You haven’t paid yet. So what else do you now have?' },
        ],
        examples: { weak: 'You got more snacks today.', strong: 'Inventory, an asset, goes up by $500, and accounts payable, a liability, goes up by $500 because you owe the supplier.' },
      },
      learned: { title: 'Double entry', summary: 'Every transaction touches at least two accounts. Buying on credit adds an asset and a liability of the same size, so the equation stays balanced.' },
    },
    {
      id: 'sale',
      source: 'Revenue is not profit: profit = revenue − cost of goods sold.',
      title: 'The first big sale',
      minutes: 4,
      scenario: { title: 'Rush hour', villain: 'the rush', text: 'Lectures end and students flood in. You sell $300 of snacks for cash. Those snacks cost you $200.' },
      predict: {
        question: 'How much profit did you make?',
        options: [
          { text: '$300, the cash you took in', short: '$300' },
          { text: '$200, what the snacks were worth', short: '$200' },
          { text: '$100', short: '$100' },
          { text: '$0, because you still owe the supplier', short: '$0' },
        ],
        correct: 2,
      },
      reveal: {
        actual: '$100 profit',
        chart: { title: 'Cash in vs profit', groups: [{ label: 'Cash in', tone: 'slow', values: [0, 45, 90] }, { label: 'Profit', tone: 'good', values: [0, 15, 30] }] },
        takeaway: 'Your till has $300 more in it, but your profit is only a third of that. Where did the rest go?',
      },
      teach: {
        question: 'Why is your profit not $300?',
        keyIdeas: [
          { id: 'subtract-cost', label: 'Profit = revenue minus the cost of goods sold', patterns: ['cost', 'minus', 'subtract', 'less', 'take away', 'expense', '- ?\\$?200'], hint: 'What did those snacks cost you in the first place?' },
          { id: 'cash-not-profit', label: 'Cash received is revenue, not profit', patterns: ['revenue', 'cash', 'sales', 'not (the same|profit)', 'money (in|received)'], hint: 'Is all the money you took in really yours to keep?' },
        ],
        examples: { weak: 'Because you received cash from the sale.', strong: 'Profit is revenue minus the cost of the snacks sold: $300 − $200 = $100. The cash received is revenue, not profit.' },
      },
      learned: { title: 'Revenue vs profit', summary: 'Revenue is what customers pay you. Profit is what’s left after subtracting what the goods cost you.' },
    },
    {
      id: 'pay',
      source: 'Paying a supplier you owe reduces cash and accounts payable by the same amount; it is not an expense.',
      title: 'Paying the supplier',
      minutes: 4,
      scenario: { title: 'Payday', villain: 'the supplier', text: 'A month later you pay the supplier the $500 you owed. Your till looks a lot emptier.' },
      predict: {
        question: 'What happens to your profit?',
        options: [
          { text: 'It falls by $500', short: 'Falls $500' },
          { text: 'It rises, because the debt is gone', short: 'Rises' },
          { text: 'It does not change', short: 'No change' },
          { text: 'It becomes negative', short: 'Negative' },
        ],
        correct: 2,
      },
      reveal: {
        actual: 'Profit did not change at all',
        chart: { title: 'Cash vs profit, before and after paying', groups: [{ label: 'Cash', tone: 'bad', values: [100, 100, 40] }, { label: 'Profit', tone: 'good', values: [30, 30, 30] }] },
        takeaway: '$500 left your till, but your profit didn’t move. Why not?',
      },
      teach: {
        question: 'Why didn’t paying $500 reduce your profit?',
        keyIdeas: [
          { id: 'cash-down', label: 'Cash (an asset) goes down', patterns: ['cash', 'asset', 'less money', 'money (goes )?down', 'till'], hint: 'What happened to your cash?' },
          { id: 'liability-down', label: 'What you owe (a liability) goes down by the same amount', patterns: ['payable', 'liabilit', 'debt', 'owe'], hint: 'And what happened to what you owed?' },
        ],
        examples: { weak: 'Because you just paid what you owed.', strong: 'Cash goes down by $500 and accounts payable goes down by $500, so profit is unchanged. Paying a debt is not an expense.' },
      },
      learned: { title: 'Paying debts isn’t an expense', summary: 'Paying a supplier lowers cash and what you owe by the same amount. The expense was already counted when the goods were sold.' },
    },
  ],
};
