import type { Factor, Value } from './world';

/*
 * Hand-written parts for the papers found on the lake. Each lake picks its own.
 * PLAIN describes a condition without using the game's word for it.
 * LIKE leans on an uncommon fish the player has already met.
 * NOT rules everything else out.
 */
type Lines = readonly string[];
type By<F extends Factor> = Partial<Record<Value<F>, Lines>>;

export const PLAIN: { [F in Factor]: By<F> } = {
  spot: {
    dock: ['I never once had to leave the boards for it.', 'You could catch it in your slippers.', 'It comes right up to where the lamp hangs. I did not even untie the boat.'],
    reeds: ['The frogs stop when it is near. You cannot see ten feet for stems.', 'Take something for the midges.', 'It likes a bit of rustling on both sides.'],
    still: ['I rowed until there was nothing on any side of me, and the water like a table.', 'It wants a great deal of room and no company.', 'You will know the place, because there is nothing there to know it by.'],
    chapel: ['I could have tied up to the weathervane.', 'I took my hat off, rowing in. One does.', 'Looking down past the bait, I could see slates, all still in their rows.'],
    hidA: ['There were apples over my head the whole time.', 'You pick your way between the branches, and mind the fruit.', 'It smelled of cider. A mile from land.'],
    hidB: ['I fished beneath the third lamp post, where the lane bends.', 'Somebody still lights the lamps along there. I kept my voice down.', 'I tied up to a lamp post. I do not intend to explain that.'],
  },
  depth: {
    shallow: ['An underarm lob is plenty.', 'No further out than a small child throws a stone.', 'It was nearly under my feet.'],
    middle: ['Not at your feet, and not over the edge. In between.', 'Half your line. Keep the rest for something else.', 'Where the water stops being green and has not yet gone black.'],
    deep: ['I put my back into it and let all the line go.', 'The float was so far out I had to squint.', 'Past the edge, where the bottom gives up.'],
  },
  time: {
    dawn: ['The kettle was on, and the birds had only just started.', 'The grass was still wet and nobody was about yet.', 'I put the lamp out just as I felt the bite.'],
    day: ['My shadow was very short and right underneath me.', 'I had my sleeves rolled up and my hat over my eyes.', 'It was during lunch. It is always during lunch.'],
    dusk: ['I had lit the lamp, but it did not need lighting yet.', 'The swifts were going in and the bats were coming out.', 'They were calling the children home, across the water.'],
    night: ['I tied the hook on by feel.', 'Every window in the valley was dark.', 'I had to hold the lamp over it to see what I had.'],
  },
  weather: {
    clear: ['You could count the chimneys on the far shore.', 'Not a breath, not a drop, and the washing dry by noon.', 'There was nothing whatever in the sky.'],
    rain: ['The bucket filled itself.', 'It drummed on my hat from start to finish.', 'I wrung out both socks afterwards.'],
    fog: ['I could hear the far shore, and could not see my own float.', 'I found the end of the boat by walking into it.', 'Everything past my own hands was a rumour.'],
    storm: ['I counted four between the flash and the bang.', 'It took the hat off my head and I have not seen it since.', 'Every sensible person was under a table.'],
  },
  bait: {
    minnow: ['It wants something that was swimming this morning.', 'It likes to be sent a small friend.', 'I borrowed one from under the dock. I did not give it back.'],
    grub: ['My fingers glowed until breakfast.', 'You need not carry a lamp. The bait will do.', 'I got the bait from behind a perch’s ear, if perch have ears.'],
    thimble: ['It has no interest in anything you could eat. It came for something she used to sew with.', 'Not a worm. A small cup made of silver, for one finger.'],
    candle: ['It came for a light that had already gone out.', 'Wax and a bit of string. It took it very gently.'],
  },
  moon: {
    new: ['The stars had the place to themselves.', 'I looked for the moon and there was a hole where it should have been.', 'The nights were as black as they get, that week.'],
    half: ['As if somebody had folded the moon, to put it away.', 'The moon could not make up its mind.', 'There was some moon. Not all of it.'],
    full: ['You could have read a newspaper by it, those nights.', 'The dogs were restless all along the shore, looking up.', 'The moon had filled right out.'],
  },
};

/** {fish} is an uncommon fish that wants the same thing. */
export const LIKE: { [F in Factor]: Lines } = {
  spot: ['It has the {fish} for a neighbour.', 'Wherever you find the {fish}, stop there.'],
  depth: ['Cast as you would for the {fish}.', 'It lies alongside the {fish}, no nearer and no further.'],
  time: ['It keeps the same hours as the {fish}.', 'If you have missed the {fish}, you have missed them both.'],
  weather: ['{fish} weather. Every time.', 'I will say this: I came home with a {fish} as well, that day.'],
  bait: ['It eats what the {fish} eats.', 'Whatever you give the {fish}, give it that.'],
  moon: ['The same moon that brings the {fish}.', 'The {fish} is about when it is. They look up at the same thing.'],
};

/** Three (or two) of these leave one thing standing. */
export const NOT: { [F in Factor]: By<F> } = {
  spot: { dock: ['not off the dock'], reeds: ['not in among the reeds'], still: ['not out in the open'], chapel: ['not by the steeple'] },
  depth: { shallow: ['not close in'], middle: ['not halfway'], deep: ['not at the end of a long cast'] },
  time: { dawn: ['nothing at first light'], day: ['nothing with the sun up'], dusk: ['nothing as the light goes'], night: ['nothing after dark'] },
  weather: { clear: ['not under a clean sky'], rain: ['not in the wet'], fog: ['not in fog'], storm: ['not with thunder about'] },
  bait: { worm: ['it will not look at a worm'], minnow: ['it lets a minnow swim straight past'], grub: ['it does not care for anything that glows'] },
  moon: { new: ['not on a moonless night'], half: ['not under half a moon'], full: ['not under a full moon'] },
};
export const NOT_CLOSE: { [F in Factor]: Lines } = {
  spot: ['I have run out of map to try, all but one corner.', 'That leaves one place anybody has a name for.'],
  depth: ['You see where that leaves you.', 'So think about it.'],
  time: ['There is one part of the day I have not tried.', 'I have been asleep for the only hours left.'],
  weather: ['That leaves one sort of sky.', 'There is one kind of weather I have been putting off.'],
  bait: ['There is not much left in the tin.', 'I have one other thing in the tin and I am not sure about it.'],
  moon: ['So watch the sky for the other.', 'I have been keeping count of the nights.'],
};
/** Only used if someone has been stuck a long while. {v} is the plain word. */
export const BLUNT: { [F in Factor]: string } = {
  spot: 'Since you ask: {v}. That is where it lives.', depth: 'Since you ask: it lies {v}.', time: 'Since you ask: {v}. It keeps to that.',
  weather: 'Since you ask, the sky that brings it is this one: {v}.', bait: 'Since you ask, it wants {v}.', moon: 'Since you ask: {v}. No other.',
};

/** Who wrote it, and how each of them brings up a fish. {called} is how they speak of it. */
export const VOICES = {
  sexton: { from: 'From the sexton’s account book', open: ['Item: {called}.', 'Seen again: {called}.', 'Entered under Other: {called}.'] },
  child: { from: 'From a school copybook', open: ['My uncle says there is no such thing as {called} but I have seen it.', 'Today I will write about {called}.', 'I did not make up {called}.'] },
  ferry: { from: 'From the ferryman’s ledger', open: ['One passenger asked about {called}. I told them this much for nothing.', 'About {called}, since people will not leave it alone.', 'No fares today. {Called} was about.'] },
  survey: { from: 'Surveyor’s field notes, page torn', open: ['Observed: {called}. Not for the report.', 'I am told to disregard {called}. I have not been able to.', 'Third sighting of {called}.'] },
  letter: { from: 'A postcard, never sent', open: ['You asked after {called}.', 'You will laugh, but {called} came by again.', 'I thought of you when I saw {called}.'] },
} as const;
export type Voice = keyof typeof VOICES;

export const LINES = {
  first: ['Put {x} at your back and row for {y}. You will go right through the middle of it.', 'It lies somewhere on the line from {x} to {y}. That is half of the secret.'],
  second: ['The old boys had it that you want {x} dead behind and {y} dead ahead. Where that crosses the other line, stop.', 'If you can see {x} over one end of the boat and {y} over the other, you are on the second line. Look for where the two lines meet.'],
  what: ['There were apples floating in the boat when I got home. I had not been near a tree. I had not been near land.', 'I dreamed I rowed in among branches, and the fruit was still on them.'],
};
export const LANE = {
  line: ['The lane ran straight from {x} to {y}, before. It still does. It is only lower down.', 'Row from {x} straight at {y}. The lane is under you the whole way.'],
  far: ['The lamps begin as far from {a} as {p} is from {q}. I paced both, when you still could.', 'Measure {p} to {q}. Now measure the same from {a}. That is where the first lamp stands.'],
  side: ['It is the {x} end you want, not the {y} end.', 'Nearer {x} than {y}, if you are getting muddled.'],
  sky: ['The lamps are only lit sometimes. I can only tell you how it was when I saw them. {plain}', 'Go to the lamps at the wrong time and there is only water. I went at the right time. {plain}'],
};

/** Things you hear about in signs when a cast is nearly right. By what is wrong. */
export const NEARLY: { [F in Factor]: Lines } = {
  spot: ['A large shape goes by, on its way to somewhere else.'],
  depth: ['Something big moves, but not where your float is.'],
  time: ['Something stirs, and settles again. Too soon, or too late.'],
  weather: ['Something rises, looks at the sky, and goes back down.'],
  bait: ['Something large noses the bait, and is not interested.'],
  moon: ['Something waits a while underneath, as if for better light.'],
};
