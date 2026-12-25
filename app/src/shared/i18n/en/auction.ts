// The English of auction: see en/index.ts for how a key is written and noted.
export default {
  // An item the game has no row of, named by its number. {id}: the item's number.
  unknownItem: 'Item {id}',

  // The house the prices are of (shared/ah.ts), on the button at the top right and in the chooser.
  house: {
    // On the button that opens the chooser. {number}: the house's number; {side}: auction.side; {ruleset}: auction.ruleset.
    line: 'House {number} · {side} · {ruleset}',
    // A ruleset the app has no name for. {id}: its number.
    unknownRuleset: 'Ruleset {id}',
  },
  // The sides of a house, as the game names its factions.
  side: {
    alliance: 'Alliance',
    horde: 'Horde',
    neutral: 'Neutral',
  },
  // The rulesets of the realms, as the game names them.
  ruleset: {
    normal: 'Normal',
    pvp: 'PvP',
    roleplay: 'Roleplay',
    roleplayPvp: 'Roleplay PvP',
  },
  // The categories on the left the game has no name for, and where armour is worn (shared/ah.ts).
  category: {
    // Items the game gives no class.
    noClass: 'Other',
    // {id}: the number of the class.
    unknownClass: 'Class {id}',
    // {id}: the number of the subclass.
    unknownSub: 'Subclass {id}',
  },
  // Where armour is worn: the third level of the categories, under a kind of armour. Short.
  slot: {
    head: 'Head',
    neck: 'Neck',
    shoulder: 'Shoulder',
    shirt: 'Shirt',
    chest: 'Chest',
    waist: 'Waist',
    legs: 'Legs',
    feet: 'Feet',
    wrist: 'Wrist',
    hands: 'Hands',
    finger: 'Finger',
    trinket: 'Trinket',
    offHand: 'Off Hand',
    back: 'Back',
    tabard: 'Tabard',
    heldInOffHand: 'Held In Off-hand',
    relic: 'Relic',
  },

  // The bar at the top of the Auction House tab (Auction.svelte).
  tools: {
    searchPlaceholder: 'Search the auction house: a name, or "an exact name"',
    // Read aloud only.
    searchLabel: 'Search the auction house',
    // A button: short.
    filters: 'Filters',
    // The same button while some filters are set. {count}: how many.
    filtersOn: 'Filters · {count}',
    // The two buttons side by side that show prices for one item or for a full stack: short. The group is read aloud as "Prices".
    prices: 'Prices',
    perUnit: 'Per unit',
    perStack: 'Per stack',
    // Bold, above the age of the prices. {time}: an hour, 14:05.
    pricesOf: 'Prices of {time}',
    // Below auction.tools.pricesOf, when the last download failed. {age}: auction.age.
    notUpdated: '{age}, not updated',
    // The Chinese servers (M30): over the age of the prices. {time}: an hour, 14:05, with its day when it is older than a day.
    scannedAt: 'Scanned at {time}',
    // Below auction.tools.pricesOf. {time}: an hour, 15:05.
    nextAround: 'next around {time}',
  },
  // How old the prices are, below auction.tools.pricesOf. {count}: a number of minutes, hours or days.
  age: {
    minutes: { other: '{count} minutes old' },
    hours: { other: '{count} hours old' },
    days: { other: '{count} days old' },
  },
  // Saved searches, recent ones and favorites (M26-F8): in the list on the left, over the list of the search, and the list Favorites.
  kept: {
    // In the list on the left, under auction.nav.alerts, after a star: the list of the items starred. Short.
    favorites: 'Favorites',
    // A heading in the list on the left, shown in capitals.
    saved: 'Saved searches',
    // Under auction.kept.saved, dimmed, while there are none.
    noneSaved: 'None yet',
    // Read aloud and on hover: the cross beside a saved search, that removes it. {name}: its name.
    unsave: 'Remove {name}',
    // A heading in the list on the left, shown in capitals: the last searches typed.
    recent: 'Recent',
    // A small button at the right of auction.kept.recent, that forgets them all. Very short.
    clear: 'Clear',
    // Under auction.kept.recent, dimmed, while there are none.
    noneRecent: 'None',
    // Under the first six recent searches, a line that shows them all. {count}: how many, up to 30.
    allRecent: 'All {count}',
    // In place of auction.kept.allRecent while they all show: back to six.
    fewerRecent: 'Fewer',
    // Dimmed at the right of a recent search: how long ago it was typed. {count}: a number. Very short.
    minutes: { other: '{count} min' },
    hours: { other: '{count} h' },
    days: { one: '{count} day', other: '{count} days' },
    // Over the list of the search, while text is typed or a category or a filter is on. {count}: how many items.
    found: { one: '{count} item', other: '{count} items' },
    // A button after an empty star, beside auction.kept.found.
    saveThis: 'Save this search',
    // The field for the name of the search being saved: inside it while it is empty, and read aloud.
    name: 'Name of the search',
    // A button after that field.
    save: 'Save',
    // In place of auction.kept.saveThis when the search on show is saved already, after a star. {name}: the name it was saved with.
    savedAs: 'Saved as {name}',
    // Read aloud and on hover: the star of an item, pressed while the item is a favorite.
    star: 'Favorite',
    // Columns of Favorites, in capitals: short. The one of the last 24 hours is auction.browse.hours.
    days7: '7 days',
    lowest24: 'Lowest, 24 hours',
    // Under the list of Favorites while it is empty.
    none: 'No favorites yet: a star on an item puts it here.',
    // Under the list of Favorites.
    note: 'A star on any item puts it here. Kept for this house.',
  },
  // The row of filters below the bar, open with the Filters button.
  filters: {
    // Two fields for the level: {from} and {to} are the fields, in this order.
    level: 'Level {from} to {to}',
    // Inside the empty fields: short.
    from: 'from',
    to: 'to',
    quality: 'Quality',
    // In the list of qualities: no bound.
    any: 'Any',
    // In the list of qualities: that quality and every one above it.
    atLeast: {
      poor: 'Poor and better',
      common: 'Common and better',
      uncommon: 'Uncommon and better',
      rare: 'Rare and better',
      epic: 'Epic and better',
      legendary: 'Legendary and better',
    },
    // Two fields for the lowest price: {from} and {to} are the fields, in this order.
    lowestPrice: 'Lowest price {from} to {to}',
    // Inside the second price field: how a price is typed (g, s, c: gold, silver, copper).
    priceExample: 'e.g. 1g 50s',
    clear: 'Clear',
  },

  // The chooser of the house, shown when the house is not known or the house button is pressed.
  choose: {
    title: 'Which auction house?',
    intro: 'Twinmap shows the prices of the house your character sells at.',
    // After auction.choose.intro. {who}: a character's name; {ruleset}: auction.ruleset, in bold.
    told: 'The game says {who} plays on {ruleset}.',
    // The same with the side. {side}: auction.side.
    toldSide: 'The game says {who} plays on {ruleset}, {side}.',
    // A field label, before the list of regions (EU, US...).
    region: 'Region',
    // After the name of a ruleset, dimmed.
    readFromGame: '(read from the game)',
    // A checkbox: the house of the goblin towns, open to both sides.
    neutral: 'The neutral house (Booty Bay, Gadgetzan, Everlook)',
    // A checkbox (M26-F3): the house of the other side, beside the player's and Blackwater. {side}: auction.side of the other side; {number}: its house's number.
    otherSide: 'Show the {side} house too ({number})',
    // Under it, dimmed. Blackwater is auction.beside.blackwater.
    otherSideNote: 'For a character on the other side, or a friend there. Blackwater, the neutral house, is always beside yours.',
    // KB: kilobytes, as Windows writes them.
    download: 'Prices come once an hour from Blizzard. Twinmap downloads about 500 KB for your house and Blackwater, 400 KB more with the other side; nothing about you is sent.',
    // A button.
    show: 'Show prices',
    // Links beside auction.choose.show.
    follow: 'Follow my character',
    cancel: 'Cancel',
  },
  // What shows while there are no prices of the house.
  // Why the prices could not be had (main/prices.ts), shown in the place of the list and on hover over "not updated".
  errors: {
    noHouse: 'This house has no prices.',
    // {status}: the number of the answer of the server, as 503.
    answered: 'prices.twinmap.app answered {status}.',
    notPrices: 'prices.twinmap.app sent something else than prices.',
    unreachable: 'Twinmap could not reach prices.twinmap.app.',
  },

  wait: {
    noPrices: 'No prices yet',
    // After the error (auction.errors), on the same line.
    noEarlier: 'Twinmap has no earlier prices of this house to show.',
    worksAsBefore: 'Everything else in Twinmap works as before.',
    // A button.
    again: 'Try again',
    getting: 'Getting the prices',
    // {house}: auction.house.line.
    of: 'Of {house}, from prices.twinmap.app.',
  },

  // The Chinese servers (M30), whose prices come from the players' scans.
  scans: {
    // On hover over the typical price.
    typicalTip: 'The median of the lowest prices in the scans of the last 24 hours, one an hour at most. Empty with fewer than 4.',
    // Under the list of items.
    typicalNote: 'Typical: over the scans of the last 24 hours, one an hour at most. Empty with fewer than 4.',
    // The heading over the line that follows, in place of the list of lots.
    onSale: 'On sale at the last scan',
    // {count}: how many on sale; {price}: the lowest price.
    from: '{count} from {price}',
    noLots: 'A scan reads the lowest price of an item and how many are on sale, not the price of each lot. After the first ones, the price may be higher.',
    // "Put it up at" is auction.mine.colPutUp.
    sellNote: '"Put it up at": 1 copper under the lowest of the last scan. "!": that lowest is far under the typical price, so check it in the game first.',
    // On hover over a price with a "!".
    sellLow: 'The lowest is far under the typical price of the last 24 hours, {price}. It may be a single piece put up by mistake.',
    // In the choice of the house, in place of auction.choose.download.
    download: 'Blizzard does not publish the prices of the Chinese servers. These come from players who scan the auction house with Twinmap. Nothing about you is sent to see them.',
    // In place of auction.foot.source, in bold, in auction.scans.foot.
    source: 'Auction prices: scans by Twinmap players',
    foot: '{source}. They can be late, incomplete or wrong. Twinmap is not affiliated with or endorsed by Blizzard.',
    // In place of the prices, when nobody scanned the house.
    none: 'No scan of this house yet',
    noneWhy: 'Blizzard does not publish the prices of the Chinese servers, so players collect them in the game. Nobody has shared a scan of this house in the last 30 days.',
    // To who shares already.
    noneOn: 'Open the auction house in the game and keep it open for about a minute. The scan is sent when the game saves its files: at logout, or when you type /reload. Its prices show here within about an hour.',
    // To who does not share, over the button auction.share.title.
    noneOff: 'You can be the first: share the prices your characters see.',
    // As auction.page.checked.
    checked: 'Checked at every new scan while Twinmap is open.',
    // As auction.chart.noteHours.
    notePoints: 'Only prices really collected are drawn: one point a scan, one an hour at most. The typical price starts at the fourth point of 24 hours.',
  },
  // The consent (M30), asked once to who plays on a Chinese server. Its buttons are participate.yes, no and full.
  share: {
    // Also the heading in Settings and a button.
    title: 'Share auction prices',
    what: 'Blizzard does not publish the prices of the Chinese servers, so players collect them. If you share, the addon scans the auction house when you open it, for about a minute and at most every 15 minutes, and Twinmap sends the prices for everyone to see.',
    sent: "Sent: item numbers, lowest prices, quantities, the time and the house. Never a name: not yours, not your characters', not a seller's.",
    // "Settings, under Privacy": settings.categories.privacy.
    later: 'Off unless you say yes. You see the prices either way, and you can change your mind in Settings, under Privacy.',
  },

  // The list on the left: short lines.
  nav: {
    // A heading, shown in capitals.
    yours: 'Yours',
    mine: 'My items',
    alerts: 'Alerts',
    // A heading, shown in capitals; also read aloud as the name of the list.
    categories: 'Categories',
    all: 'All items',
    // A heading, shown in capitals (M26): lists that look for something worth doing.
    find: 'Find',
    // Under auction.nav.find: what costs less at another house than here.
    otherHouses: 'Other houses',
    // Under auction.nav.find (M26-F4): what is on sale under what it is worth.
    deals: 'Deals',
    // Under auction.nav.find (M26-F5): what the characters' recipes cost and leave, and their shopping lists.
    crafting: 'Crafting',
  },

  // The page of an item.
  page: {
    // On top of the list of kinds, in capitals, after an arrow. {place}: auction.nav.mine, auction.nav.alerts, auction.page.theSearch or a category.
    back: 'Back to {place}',
    theSearch: 'the search',
    // On the page of an item that is not on sale now, under its name.
    notOnSale: 'Not on sale at this auction house now.',
    // Below the name, after its kind and a dot. {level}: a level.
    requiresLevel: 'requires level {level}',
    itemLevel: 'item level {level}',
    // Four small headings in capitals over the prices: short.
    lowest: 'Lowest',
    typical: 'Typical',
    available: 'Available',
    vendorGives: 'Vendor gives',
    // A heading in capitals over the list of what is on sale.
    onSale: 'On sale now, cheapest first',
    // The columns of that list, in capitals: short.
    priceEach: 'Price each',
    howMany: 'How many',
    upToHere: 'Up to here',
    costUpToHere: 'Cost up to here',
    // Below the list. {time}: an hour, 14:05.
    asAt: 'As the house was at {time}. Prices are per unit; what is on sale now may differ.',
    // Buying N (M26-F7), under the chart. A heading in capitals.
    buy: 'Buy',
    // Beside a field where one writes how many pieces to buy: short.
    buyCount: 'How many',
    // Beside the field. {count}: pieces; {price}: the coins of all of them.
    buyFor: '{count} for {price}',
    // After auction.page.buyFor, dimmer. {price}: coins each.
    buyAverage: 'average {price}',
    buyLast: 'last lot at {price}',
    // A tag in capitals when fewer are on sale than asked. {count}: all those on sale.
    buyShort: 'Only {count} on sale',
    // On hover of auction.page.buyFor: a title, then a line for each lot. {count}: pieces; {price}: coins each.
    buyFrom: '{count} from the cheapest lots',
    buyLot: '{count} at {price}',
    // On hover, between the lots, when more than 8 are taken: those not shown. {count}: lots; {pieces}: pieces.
    buyMore: '{count} more lots, {pieces} pieces',
    // On hover: the last line, and the two lines under auction.page.buyAverageWhy.
    buyTotal: 'Total',
    buyPieces: 'Pieces',
    // On hover of auction.page.buyAverage: a title.
    buyAverageWhy: 'The total over the pieces',
    // On hover of auction.page.buyLast. {count}: pieces taken from that lot; {all}: on sale in it.
    buyLastWhy: 'The dearest lot taken: {count} of its {all}.',
    // Under the list of what is on sale. {count}: pieces.
    buyNote: 'In blue the lots that {count} would take.',
    // A heading in capitals on the right.
    youHave: 'You have',
    // A line under auction.page.youHave. {count}: how many; {who}: a character's name, in its colour; {place}: auction.held.
    have: '{count} · {who}, {place}',
    // After auction.page.have or in auction.page.kindOnly, for an item with no bonuses: the kind of the item alone.
    plain: 'plain',
    // After auction.page.have, dimmed, when it is another kind of the item. {kind}: its bonuses ("of the Eagle") or auction.page.plain.
    otherKind: '({kind})',
    none: 'None, on any character of this house',
    // A heading in capitals.
    disenchant: 'If you disenchant it',
    // Two small headings in capitals: short.
    expected: 'Expected',
    best: 'Best',
    // Under auction.page.expected, when some of what it gives is not on sale.
    notAllOnSale: 'not all on sale',
    // Under auction.page.best: short.
    disenchantIt: 'disenchant it',
    sellIt: 'sell it',
    vendorIt: 'vendor it',
    // What disenchanting gives: {draws} is a list of auction.page.draw, joined by commas; {time}: an hour.
    draws: '{draws}, at the lowest prices of {time}.',
    // {item}: an item's name; {count}: how many, "1" or "1-3"; {chance}: a percentage.
    draw: '{item} {count} ({chance}%)',
    // A heading in capitals over the alert form.
    alert: 'Alert',
    // {when}: a list of auction.when.
    whenLowest: 'When the lowest {when}',
    // {field}: a field where the price is typed.
    silver: '{field} silver',
    // Read aloud only, for that field.
    priceLabel: 'Price in silver',
    // Dimmed after the price field. {price}: the lowest price now, in coins.
    now: 'now {price}',
    // In place of the price field when auction.when.appears is chosen.
    appearsNote: 'When it is on sale again, after an hour with none.',
    // A checkbox. {kind}: its bonuses ("of the Eagle") or auction.page.plain.
    kindOnly: 'This kind only ({kind})',
    // A checkbox.
    inGame: 'Tell me in the game too',
    // After an alert is set. {see}: the link auction.page.seeAlerts.
    alertSet: 'Alert set. {see}',
    seeAlerts: 'See alerts',
    // A button.
    setAlert: 'Set alert',
    checked: 'Checked every hour while Twinmap is open.',
    playFirst: 'Play a character with the addon on to set alerts for it.',
    // A heading in capitals.
    findInGame: 'Find it in the game',
    // The item's name, to type in the game's search. {name}: the name.
    quoted: '"{name}"',
    // A link that copies the name, then says it is done: short.
    copy: 'Copy',
    copied: 'Copied',
  },
  // What an alert waits for, in the list after auction.page.whenLowest.
  when: {
    below: 'goes below',
    above: 'goes above',
    appears: 'appears at all',
  },

  // The list of alerts (Alerts on the left).
  alerts: {
    // The columns, in capitals: short.
    item: 'Item',
    whenLowest: 'When the lowest',
    now: 'Now',
    state: 'State',
    inGame: 'In game',
    // After an item's name, dimmed: the alert is for every kind of the item.
    anyKind: 'any kind',
    // In the column auction.alerts.whenLowest. {price}: a price in coins.
    below: 'goes below {price}',
    above: 'goes above {price}',
    // In the column auction.alerts.now.
    notOnSale: 'not on sale',
    // In the column auction.alerts.state, after a dot. {time}: an hour.
    met: 'Met at {time}',
    // The same with the lowest price then. {price}: a price in coins.
    metAt: 'Met at {time}, {price}',
    waiting: 'waiting',
    // In the column auction.alerts.inGame: short.
    sent: 'sent',
    on: 'on',
    off: 'off',
    // A small button.
    remove: 'Remove',
    none: 'No alerts at this house yet. Open an item and set one on the right of its page.',
    // "Now" and "Attention" are the tab Now and its part Attention.
    note: 'Alerts are checked each hour when new prices arrive, only while Twinmap is open. A met alert shows here, in Now under Attention, and in the game if you choose so.',
  },

  // The list of My items: what the characters of the house hold.
  mine: {
    // Three small headings in capitals over the totals: short.
    worthAh: 'Worth at the auction house',
    atVendor: 'At a vendor',
    notOnSale: 'Not on sale now',
    // Under auction.mine.notOnSale. {count}: how many.
    items: { other: '{count} items' },
    // Read aloud only: the buttons that choose where the items are.
    where: 'Where',
    // Buttons side by side: short.
    everything: 'Everything',
    // The columns, in capitals: short.
    colItem: 'Item',
    colWhere: 'Where',
    colHowMany: 'How many',
    colPutUp: 'Put it up at',
    colUnder: 'Under it',
    colHours: '24 hours',
    colDays: '7 days',
    colAll: 'All of them',
    colBetter: 'Better',
    // In the column auction.mine.colBetter, in capitals: very short. AH is the auction house.
    better: {
      ah: 'AH',
      vendor: 'Vendor',
      disenchant: 'Disenchant',
    },
    // In the column auction.mine.colPutUp, dimmed: not on sale now, nor on 5 of the last 7 days.
    setOwn: 'set your own',
    // The tip of auction.mine.worthAh.
    worthAhTip: 'At the prices of "Put it up at", after the 5% cut.',
    // Over the list. "Put it up at" is the column auction.mine.colPutUp.
    sellNote: '"Put it up at": 1 copper under the lowest, or under the cheapest lot that is not an exception. Point at a price to see why.',
    // The tips of auction.mine.colPutUp, in bold. {price}: a price in coins.
    sellLowest: '1 copper under the lowest, {price}',
    sellPast: 'Just under {price}',
    // Under auction.mine.sellPast. {count}: how many pieces; {share}: a percentage. Then two lines, auction.deals.lowestNow and auction.mine.typicalNow, each before a price.
    sellPastHow: {
      one: 'The cheapest piece is far under the typical of now and only {share} of what is on sale: taken as an exception, it will be bought soon.',
      other: 'The {count} cheapest are far under the typical of now and only {share} of what is on sale: taken as an exception, they will be bought soon.',
    },
    typicalNow: 'Typical now',
    // In bold; then auction.deals.usualTip and its days.
    sellNobody: 'Nobody sells it now.',
    sellNone: 'Not on sale now, nor on 5 of the last 7 days: set your own price.',
    // The last line of the tip, in orange. {price}: a price in coins.
    sellHigh: 'Far above what it usually costs at least, {price}: it may not sell.',
    // The tip of auction.mine.colUnder.
    underTip: 'Pieces on sale for less than the price to put it up at.',
    // The tips of auction.mine.colHours and colDays, in bold; then a line for the first hour or day and one for auction.mine.now, each with a price.
    hoursTip: 'Lowest, last 24 hours',
    daysTip: 'Typical, last 7 days',
    now: 'Now',
    // The tip of auction.mine.colBetter, in bold; then three lines, each before a price.
    betterTip: 'What reaches you, each',
    betterAh: 'At the AH, after 5%',
    betterVendor: 'At a vendor',
    betterDisenchant: 'Disenchanted, after 5%',
    none: 'No character of this house yet. Play one with the Twinmap Forever addon on, and its bags show here.',
    // "Better" is the column auction.mine.colBetter.
    betterNote: '"Better" counts the 5% the auction house keeps; the deposit is not counted.',
    // After auction.mine.betterNote. {count}: how many characters; {names}: their names, joined by commas; {region}: EU, US...; {ruleset}: auction.ruleset.
    guessed: {
      one: '{names}: counted as playing {region} {ruleset}, which the game has not told yet for this character.',
      other: '{names}: counted as playing {region} {ruleset}, which the game has not told yet for them.',
    },
  },
  // Where a character keeps an item: on the buttons and in the column of My items. Short.
  place: {
    bags: 'Bags',
    bank: 'Bank',
    worn: 'Worn',
  },
  // The same inside the line auction.page.have, after a comma.
  held: {
    bags: 'bags',
    bank: 'bank',
    worn: 'worn',
  },

  // My auctions (M26-F9): the characters' own auctions, read by the addon at the auction house, against the prices.
  auctions: {
    // In the list on the left, under auction.nav.yours, and on Back from the page of an item.
    nav: 'My auctions',
    // A small red mark beside auction.auctions.nav. {count}: how many auctions.
    badge: '{count} undercut',
    // On top of the list. {total}: how many auctions; {time}: the hour of the prices.
    undercutAt: { one: '{count} of {total} undercut at {time}', other: '{count} of {total} undercut at {time}' },
    // A box to tick: an auction undercut becomes an alert, said in the game's chat too.
    tell: 'Tell me, and in game, when one is undercut',
    readBy: 'Read by the addon when a character opens the auction house; compared with every new listing.',
    // After auction.auctions.readBy. {list}: auction.auctions.readOne for each character, joined by commas.
    lastRead: 'Last read: {list}.',
    // {who}: a character; {time}: a day and an hour.
    readOne: '{who} on {time}',
    // The columns, in capitals: short.
    colName: 'Name',
    colEach: 'Yours, each',
    colLowest: 'Lowest now',
    colStatus: 'Status',
    colEnds: 'Ends',
    colAgain: 'Put again at',
    // In the column auction.auctions.colStatus, in capitals: very short.
    undercut: 'Undercut',
    lowest: 'Lowest',
    // After auction.auctions.undercut. {count}: how many pieces are on sale cheaper.
    under: { one: '{count} under', other: '{count} under' },
    // On hover over auction.auctions.undercut, then a line for each lot: auction.auctions.lot.
    whyLots: { one: '{count} lot cheaper than yours:', other: '{count} lots cheaper than yours:' },
    // {count}: how many in the lot; the price of one follows.
    lot: '{count} at',
    // The last line on hover; the price follows.
    again: 'To be the lowest again:',
    // In the column auction.auctions.colEnds. {count}: minutes or hours.
    endsMinutes: { one: 'in about {count} min', other: 'in about {count} min' },
    endsHours: { one: 'in about {count} h', other: 'in about {count} h' },
    none: 'No auction of yours on sale at this house. Open the auction house in the game with the Twinmap Forever addon on, and your auctions show here.',
  },

  // The list of every item on sale.
  browse: {
    // The columns, in capitals: short.
    name: 'Name',
    lowest: 'Lowest',
    typical: 'Typical',
    available: 'Available',
    vendor: 'Vendor',
    hours: '24 hours',
    // After the name of an item sold in several kinds, after an arrow. {count}: how many.
    kinds: { one: '{count} kind', other: '{count} kinds' },
    // Before the lowest price of an item sold in several kinds, dimmed.
    from: 'from',
    // The kind of an item with no bonuses, in the list of its kinds.
    plainRow: '(plain)',
    // When nothing is found. {typed}: what was searched; {category}: a category, its levels joined by dots.
    nothing: {
      typed: 'Nothing on sale answers "{typed}".',
      typedIn: 'Nothing on sale answers "{typed}" in {category}.',
      filters: 'Nothing on sale answers these filters.',
      filtersIn: 'Nothing on sale answers these filters in {category}.',
    },
    // A button at the end of a long list. {count}: how many more rows; {total}: how many in all.
    more: 'Show {count} more of {total}',
  },

  // The houses beside the one on show (M26-F3): Blackwater, the neutral house of the goblin towns, always; the other side's when asked for.
  beside: {
    // The neutral house, as the game names it (AuctionHouse 117, "Blackwater Auction House"), short: a column of the list, a label.
    blackwater: 'Blackwater',
    // A house, on the page of an item and in tips. {name}: auction.beside.blackwater or auction.side; {number}: its number.
    house: '{name} ({number})',
    // The house on show, the same way. {number}: its number.
    here: 'Here ({number})',
    // The heading of the tip over a price of another house: with Blackwater, or with Blackwater and the other side.
    lowestTwo: 'Lowest in your two houses',
    lowestThree: 'Lowest in the three houses',
    // In a tip, and on the page of an item, in place of a price.
    notOnSale: 'not on sale',
    // On the page of an item, under the lowest of a house. {price}: a price in coins; {count}: how many on sale.
    typicalOnSale: 'typical {price} · {count} on sale',
    // Under that at Blackwater, and in the tip of the column: bought there and sold here, what is left of one. {price}: a price in coins.
    eachAfterCut: '{price} each after the cut',
    // Lines of a tip, before a price: what selling here leaves, and what it cost there. {name}: auction.beside.blackwater or auction.side.
    soldHere: 'Sold here, after 5%',
    boughtThere: 'Bought at {name}',
    each: 'Each',
  },
  // The list Other houses: what costs less at another house than it sells for here.
  otherHouses: {
    // Under the buttons with the houses. {time}: an hour, 14:05.
    note: 'Bought there, sold here at the lowest after the 5% the auction house keeps; the deposit is not counted. Prices of {time}.',
    // After auction.otherHouses.note, when the other side's house is shown.
    otherSide: 'The house of the other side is not yours: through a character there, or a friend.',
    // The columns, in capitals: short. The house's own column is auction.beside.blackwater or auction.side.
    name: 'Name',
    here: 'Here',
    difference: 'Difference',
    each: 'Gain each',
    pieces: 'Pieces',
    gain: 'Gain',
    // In the tip of the column auction.otherHouses.gain. {name}: auction.beside.blackwater or auction.side; {price}: a price in coins.
    gainNote: 'On every piece at {name} that costs less than {price}.',
    none: 'Nothing costs less there now.',
  },
  // The list Deals (M26-F4): what is on sale under what it is worth, in three tabs. Its other columns are auction.browse.name,
  // auction.browse.lowest, auction.otherHouses.pieces, auction.otherHouses.gain, auction.browse.hours.
  deals: {
    // The tabs, short buttons side by side.
    tab: {
      usual: 'Under the usual',
      vendor: 'Under the vendor',
      disenchant: 'Under disenchanting',
    },
    // Under the tabs, one for the tab shown, then auction.deals.gainNote.
    note: {
      usual: 'At least 20% under what it usually costs at least: the median of the lowest of each of the last 7 days, on sale on 5 of them at least. Poor items left out.',
      vendor: 'Bought here and sold to a vendor: no cut.',
      disenchant: 'Under what disenchanting it gives on average at the lowest prices of now, sold here after the 5% cut. Enchanting is needed.',
    },
    // {time}: an hour, 14:05.
    gainNote: 'Gain: on every piece under that price. Prices of {time}.',
    // The column of what one is worth, in capitals: short.
    worth: {
      usual: 'Usually from',
      vendor: 'Vendor gives',
      disenchant: 'Disenchanted',
    },
    // A column in capitals, short: how far under the worth the lowest is, a percentage.
    under: 'Under by',
    // The tip of auction.deals.worth.usual. {price}: a price in coins. Then a line for each day, with auction.chart.today or a date.
    usualTip: 'Usually from {price}',
    usualHow: 'The median of the lowest of each day it was on sale:',
    // The tip of auction.deals.worth.vendor. {price}: a price in coins.
    vendorTip: 'A vendor gives {price} for one',
    vendorHow: 'Bought here, sold to any vendor: no cut.',
    // The tip of auction.deals.worth.disenchant. {price}: a price in coins. Then a line for each draw (auction.page.draw) with its lowest price.
    disenchantTip: 'Disenchanting gives {price} on average',
    disenchantHow: 'At the lowest prices of now:',
    // The last line of that tip, before a price.
    afterCut: 'After the 5% cut',
    // The tip of auction.deals.under: two lines, each before a price.
    lowestNow: 'Lowest now',
    // The tip of the gain and of the pieces. {price}: a price in coins. Then a line for each lot: auction.deals.lot and its gain.
    gainTip: '{price} in all',
    gainHow: 'For each lot at {price} or less: (worth - price) × how many.',
    // {count}: how many pieces; {price}: a price in coins.
    lot: '{count} at {price}',
    // After the first lots of that tip. {count}: how many lots are not shown.
    moreLots: { one: 'and {count} more lot', other: 'and {count} more lots' },
    // In place of the list, while the days are fetched; over it, when some could not be.
    getting: 'Getting the last 7 days…',
    noDays: 'Some of the last 7 days could not be had: deals may be missing. Try again later.',
    none: 'Nothing is under it now.',
  },

  // The list Crafting (M26-F5): the recipes the characters know with what they cost and leave, and a shopping list with
  // what is missing at the AH. Uses auction.deals.lowestNow, auction.deals.worth.usual, auction.deals.lot, auction.deals.noDays.
  crafting: {
    // The first of two tabs, short buttons side by side; the other is items.shopping.title.
    recipes: 'Recipes',
    // Read aloud: the buttons of the characters, each a first name (and, for the recipes, their professions).
    who: 'Whose',
    // The first of those buttons: the recipes of all of them.
    everyone: 'All my characters',
    // Under the tabs. {count}: how many recipes.
    note: { one: 'Each material at its lowest here, or from a vendor when that costs less; what is made at its lowest, or what it usually costs if that is less, after the 5% cut. {count} recipe they know.', other: 'Each material at its lowest here, or from a vendor when that costs less; what is made at its lowest, or what it usually costs if that is less, after the 5% cut. {count} recipes they know.' },
    // After auction.crafting.note or auction.crafting.listNote. {time}: an hour, 14:05.
    prices: 'Prices of {time}.',
    // The total over the shopping list, in capitals, small; a price under it.
    missingAh: 'Missing, at the AH',
    // The tip of that total, on top of a line for each missing material. {name}: a character's first name.
    missingFor: 'What {name} is missing',
    // Under the tabs of the shopping list. {name}: a character's first name.
    listNote: 'What {name} is making, as on the shopping list: what is missing, bought from the cheapest lots or a vendor.',
    // In place of the list while the last 7 days and the vendors are had.
    getting: 'Working out the recipes…',
    // The columns of the recipes, in capitals: short.
    recipe: 'Recipe',
    trade: 'Profession',
    materialsCol: 'Materials',
    sellsFor: 'Sells for',
    profit: 'Profit',
    margin: 'Margin',
    onSale: 'On sale',
    // A small tag after the name of a recipe made once every few days (Mooncloth, the transmutes), in capitals; then its tip.
    cooldown: 'Cooldown',
    cooldownTip: 'Made once every few days: this profit is not there every time.',
    // After the name of a recipe, a button that shows its materials under it. {count}: how many materials.
    materials: { one: '{count} material', other: '{count} materials' },
    // In the column Materials when one of them is neither on sale nor sold by a vendor.
    notAllOnSale: 'not all on sale',
    // How many of an item: "2 × Silk Cloth". {count}: a number; {item}: an item's name.
    times: '{count} × {item}',
    // Under the column Sells for, on the line of a material. {price}: a price in coins.
    each: '{price} each',
    // The word after a material in a tip: it is bought from a vendor. Its tag in the lists is auction.mine.better.vendor.
    vendor: 'vendor',
    // The word after a material in a tip: it is bought at its lowest here.
    lowest: 'lowest',
    noRecipes: 'No recipe known yet: open the window of each profession in game once, and the addon reads them.',
    // The columns of the shopping list, in capitals: short.
    material: 'Material',
    needed: 'Needed',
    has: 'Has',
    missing: 'Missing',
    eachCol: 'Each',
    cost: 'Cost',
    // In the column Missing when nothing is.
    ready: 'ready',
    // The tip of the materials. {price}: a price in coins. Then a line for each material.
    costTip: 'Materials: {price}',
    // The tip of Sells for. {price}: a price in coins. Then lines, each before a price.
    sellsTip: 'Sells for {price}',
    theLower: 'The lower of the two',
    // The last line of that tip, for a recipe that makes more than one (for one, auction.deals.afterCut). {count}: how many it makes.
    afterCutFor: 'After the 5% cut, for the {count} made',
    // In that tip, in orange, and the "!" next to the price says it. {count}: how many are on sale.
    few: 'Only {count} on sale: this price may not hold.',
    // The tip of a cost in the shopping list. {count}: how many are missing. Then a line for each lot (auction.deals.lot).
    fromLots: '{count} from the cheapest lots',
    // Under it, in orange, when fewer are on sale than are missing. {count}: how many are on sale.
    onlyOnSale: 'Only {count} on sale',
    // The tip of a cost bought from a vendor. {count}: how many; {price}: a price in coins.
    fromVendor: '{count} from a vendor at {price} each',
  },

  // The line at the bottom of the tab, that Blizzard's terms ask for.
  foot: {
    // {source} is auction.foot.source, in bold.
    attribution: '{source}, through the Battle.net API. Twinmap is not affiliated with or endorsed by Blizzard.',
    source: 'Auction data: Blizzard Entertainment',
    // At the right of the same line.
    approximate: 'Quantities are approximate',
    // A small cross at the end of the line, read aloud and on hover: hides it for good (M20-F9).
    hide: 'Hide this line',
  },

  // The chart of prices on the page of an item (Chart.svelte).
  chart: {
    // Read aloud only.
    label24h: 'Prices over the last 24 hours',
    label7d: 'Prices over the last 7 days',
    label30d: 'Prices over the last 30 days',
    // Inside the chart where nothing was collected yet.
    emptyHours: 'no prices collected yet for these hours',
    emptyDays: 'no prices collected yet for these days',
    // On a point, on hover. {time}: an hour; {typical} and {lowest}: prices; {count}: how many on sale.
    pointHour: '{time}: typical {typical}, lowest {lowest}, {count} on sale',
    // The same for a day, its numbers the mean of its hours. {time}: a day.
    pointDay: '{time}: typical {typical}, lowest {lowest}, {count} on sale (mean of its hours)',
    // Under the last day on the axis: very short.
    today: 'today',
    // A price on the axis and on hover, one letter for each coin. {amount}: a number.
    coin: {
      gold: '{amount}g',
      silver: '{amount}s',
      copper: '{amount}c',
    },
    // The legend under the chart.
    typical: 'Typical price (median)',
    lowest: 'Lowest',
    // In the legend (M26-F3), dashed: the lowest at a house beside. {name}: auction.beside.blackwater or auction.side.
    otherLowest: '{name} lowest',
    // On the gold dashed line of buying N on the chart (M26-F7). {count}: pieces; {price}: auction.chart.coin.
    bought: '{count} bought: up to {price}',
    available: 'Available',
    // Read aloud only: the two buttons beside the legend.
    range: 'Chart range',
    // Buttons: short.
    hours: '24 hours',
    days: '7 days',
    days30: '30 days',
    noteHours: 'Only prices really collected are drawn: one point an hour. The lines grow from there.',
    noteDays: 'Only prices really collected are drawn: one point a day, the lowest of the day and the mean of its hours. The lines grow from there.',
    // Read aloud after the name of the chart: how to move on it with the keys.
    keys: 'Arrows go from point to point, plus and minus zoom, Escape goes back',
    // In the box of a point of 7 days, how many on sale. {count}: a number.
    meanCount: '{count} (mean of its hours)',
    // In the box when a price is above the scale, drawn at the top with ▲.
    aboveScale: '▲ above the scale',
    // On hover over the three small buttons beside the legend (+, -, ⟲), with their keys.
    zoomIn: 'Zoom in (+)',
    zoomOut: 'Zoom out (-)',
    showAll: 'Show all of it (Esc)',
    // The note under the chart starts with one of these two. {from} and {to}: an hour or a day.
    drag: 'Drag across the chart to look closer.',
    zoomed: 'From {from} to {to}: double-click or ⟲ for all of it.',
    // At the end of the note, when prices far above the rest are drawn at the top. {count}: how many.
    peaks: { one: '{count} price far above the rest is drawn at the top (▲): point at it to read it.', other: '{count} prices far above the rest are drawn at the top (▲): point at them to read them.' },
  },

  // The live demo on the site (M32-F7), where the auction house is the visitor's character's. Approved word for word in M32-F2
  // (design/demo/m32-texts.md).
  demo: {
    // In place of the whole Auction House while the character is Castor of the recording (a name, not translated): title, reason,
    // and the button that opens the box of app.visitor.
    noPrices: 'No prices for Castor',
    noPricesWhy: "Castor is not a real character, so it has no auction house. Write your own character's name to see the prices of its house.",
    write: 'Write your character',
    // My auctions with the visitor's own character, under the title app.visitor.onlyApp.
    auctions: 'Blizzard does not share the auctions a character has up. In the app this comes from your game.',
    // Under the button auction.page.setAlert, in place of auction.page.checked: the demo is a page of the browser.
    checked: 'Checked every hour while this page is open.',
    // Under the list of alerts, in place of auction.alerts.note. "Now" and "Attention" are the tab Now and its part Attention.
    alertsNote: 'Alerts are checked each hour when new prices arrive, only while this page is open. A met alert shows here and in Now under Attention.',
  },
}
