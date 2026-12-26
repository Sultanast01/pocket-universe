// Ready-made notes so anyone (judges included) can try a subject in one tap.
// Written as clear cause and effect ("when X happens, Y follows, because…"),
// which is what makes the best predict-then-explain missions.

export const SAMPLE_NOTES = [
  {
    id: 'eco',
    label: 'Economics',
    course: 'ECO 101',
    notes: `Supply and demand

Demand is how much of a good people want to buy at each price. When the price of a good rises, people usually buy less of it, because they switch to cheaper substitutes or simply go without. This is called the law of demand.

Supply is how much sellers are willing to sell at each price. When the price rises, sellers want to sell more, because each sale earns them more money.

The market price settles where the amount people want to buy equals the amount sellers want to sell. This is called the equilibrium price.

If a bad harvest cuts the supply of tomatoes, there are fewer tomatoes for the same number of buyers. Buyers compete for them, so the price of tomatoes rises.

If a good becomes fashionable, demand rises. More people want it at every price, so both the price and the amount sold go up.

A price ceiling is a legal maximum price. If the government sets a ceiling below the equilibrium price, people want to buy more than sellers want to sell, so a shortage appears and queues form.

Goods with close substitutes have elastic demand: a small price rise makes many buyers switch. Goods with no close substitutes, like salt or petrol, have inelastic demand: people keep buying them even when the price rises.`,
  },
  {
    id: 'bio',
    label: 'Biology',
    course: 'BIO 110',
    notes: `Photosynthesis

Plants make their own food through photosynthesis. They take in carbon dioxide from the air through tiny pores in their leaves called stomata, and they take in water through their roots.

Using energy from light, plants turn carbon dioxide and water into glucose, a sugar they use for energy and growth. Oxygen is released as a waste product.

Photosynthesis happens in chloroplasts, which contain a green pigment called chlorophyll. Chlorophyll absorbs red and blue light and reflects green light, which is why most leaves look green.

The rate of photosynthesis depends on light, carbon dioxide and temperature. If a plant gets more light, it photosynthesises faster, until another factor runs short and limits it. This is called a limiting factor.

Photosynthesis is controlled by enzymes. Warmth speeds enzymes up, but if it gets too hot the enzymes are damaged, so photosynthesis slows down sharply.

On hot, dry days, plants close their stomata to stop losing water. With the stomata closed, less carbon dioxide gets in, so photosynthesis slows even though there is plenty of light.

A plant kept in the dark cannot photosynthesise. It keeps using up its stored glucose through respiration, so over time it weakens.`,
  },
  {
    id: 'phy',
    label: 'Physics',
    course: 'PHY 101',
    notes: `Heat transfer

Heat always flows from a hotter object to a colder one, until both reach the same temperature.

Conduction is heat moving through a material when particles pass energy to their neighbours. Metals are good conductors because they have free electrons that carry energy quickly. That is why a metal spoon in hot soup gets hot fast, while a wooden spoon stays cool.

Materials that conduct heat poorly are called insulators. Air is a good insulator when it is trapped and cannot move, which is why wool, feathers and foam keep things warm: they are full of tiny pockets of trapped air.

Convection is heat carried by a moving liquid or gas. When air is heated it expands, becomes less dense and rises, and cooler, denser air sinks to take its place. This is why the top of a room is warmer than the floor.

Radiation is heat carried by infrared waves, which need no material at all. This is how heat from the Sun reaches Earth through empty space.

Dark, dull surfaces absorb and give out radiation well, while light, shiny surfaces reflect it. So a black car gets hotter in the sun than a white car, and emergency blankets are shiny to reflect body heat back to the person.`,
  },
  {
    id: 'csc',
    label: 'Computer Science',
    course: 'CSC 201',
    notes: `Searching a list

Linear search checks each item in a list one by one, from the start, until it finds what it is looking for. It works on any list, sorted or not. In the worst case it must check every item, so doubling the list size doubles the time.

Binary search only works on a sorted list. It looks at the middle item first. If the target is smaller, it throws away the right half; if larger, it throws away the left half. It repeats this on the half that is left.

Because binary search halves the list at every step, it is very fast. A sorted list of 1,000 items needs at most about 10 checks, and a list of a million items needs only about 20. Doubling the list adds just one more check.

If you run binary search on a list that is not sorted, it can throw away the half that actually contains the target, so it may wrongly report that the item is missing.

Sorting a list takes time. If you only need to search once, a linear search can be cheaper than sorting first. If you will search the same list many times, sorting once and then using binary search saves time overall.

A cache keeps recently used data close by so it can be fetched quickly. If the same data is asked for again, it comes from the cache instead of being fetched from far away, so the program runs faster.`,
  },
  {
    id: 'geo',
    label: 'Geography',
    course: 'GEO 102',
    notes: `Rivers and erosion

Erosion is the wearing away of land by water, wind or ice. Rivers erode their banks and beds as they flow, and carry the loose material downstream.

The faster a river flows, the more energy it has, so it can erode more and carry bigger rocks. After heavy rain, a river carries far more water, so it flows faster and erodes much more than usual.

When a river slows down, it loses energy and drops the material it was carrying. This is called deposition. Heavy stones are dropped first, and fine mud is carried furthest.

In a bend, called a meander, water flows fastest on the outside of the bend, so it erodes the outer bank. Water is slowest on the inside, so it deposits sand there. Over time the bend grows wider and loops further across the valley.

When a river reaches the sea, it slows down suddenly and drops its sediment. If the sea's waves and tides are too weak to carry it away, the sediment builds up into a delta, like the Niger Delta.

Plant roots hold soil together. When trees are cut down near a river, the soil is no longer held in place, so rain washes more of it into the river, and the river can flood more easily because its bed fills with sediment.`,
  },
];
