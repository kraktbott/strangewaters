/*
 * SPOILERS. The whole story, as the player finds it. Plan and reasons: spoilers/story.md.
 * Every page has to make sense on its own, whenever it turns up.
 */
import type { Time, Weather } from './world';

/** Pages tied with the same thread belong together. The game never says why. */
export const THREADS = {
  bell: { name: 'the bell', col: '#8a6d2f' },
  count: { name: 'the counting', col: '#34606b' },
  her: { name: 'M.', col: '#7a3b52' },
  still: { name: 'still going on', col: '#4c6b34' },
  water: { name: 'the waterworks', col: '#5b5f6e' },
} as const;
export type Thread = keyof typeof THREADS;

export interface Page {
  id: string;
  title: string;
  from: string;
  /** {time} and {weather} are this lake's own. */
  text: string;
  threads: readonly Thread[];
  /** How it turns up. Places and people are listed below. */
  by: 'bottle' | 'shore' | 'person' | 'trap' | 'fish' | 'found' | 'end';
}

const SEXTON = 'From the sexton’s account book', CHILD = 'From a school copybook', FERRY = 'From the ferryman’s ledger', SURVEY = 'Surveyor’s field notes';

export const PAGES: readonly Page[] = [
  // Bottles, in roughly this order.
  { id: 'counted', by: 'bottle', title: 'Forty', from: CHILD, threads: ['count'], text: 'When we all left the valley Miss had me count everybody on the bank. I got forty. She said there are forty-one of us in Lower Hobbing, count again. I got forty. She said write down forty-one, there’s a good girl.' },
  { id: 'gates', by: 'bottle', title: 'Gates closed', from: SURVEY, threads: ['bell', 'water'], text: 'Heard three from the chapel. Gave the order. Gates closed, and the water let in. I asked the sexton if he had finished. He said he had finished ringing.' },
  { id: 'candles', by: 'bottle', title: 'Forty-one candles', from: SEXTON, threads: ['count', 'still'], text: 'Candles for the walk up the hill, one each: forty-one. Candles handed in at the top: forty. I have entered the other as lost. It is not lost. I can see it from here.' },
  { id: 'loaf', by: 'bottle', title: 'For the ducks', from: FERRY, threads: ['still'], text: 'Once a month I row out with flour and lamp oil, and come home without. If anyone asks, I am feeding the ducks. Ducks do not need lamp oil. Nobody has asked twice.' },
  { id: 'when', by: 'bottle', title: 'The Day We Left', from: CHILD, threads: ['bell'], text: '{time} We stood on the bank and nobody talked. The sexton rang one, and a bit later two, and a bit later three. Then he did not let go of the rope for ages.' },
  { id: 'fare', by: 'bottle', title: 'First fare', from: FERRY, threads: ['her'], text: 'First fare on the new water. One lady, one basket. I asked her, was it a return? She said no thank you, she was only going home.' },
  { id: 'rope', by: 'bottle', title: 'A long rope', from: SEXTON, threads: ['bell'], text: 'Three bells brought up out of the chapel, two shillings each. The fourth I left hanging, on a good long rope. If anybody ever means to ring it they will have to know how many, so I am not worried.' },
  { id: 'sky', by: 'bottle', title: 'Conditions on the day', from: SURVEY, threads: ['bell', 'water'], text: 'The clearing of the valley. {weather} Three bells, heard clearly by all. Everyone went on looking at the chapel for rather a long time afterwards.' },
  { id: 'photo', by: 'bottle', title: 'Everybody, on the chapel steps', from: 'A photograph, curling at the edges', threads: ['count', 'her'], text: 'The whole village in its best hats. Forty-one faces. On the back, all the names in pencil, and beside one at the end of a row: M. Tull, would not hold still.' },
  { id: 'tea', by: 'bottle', title: 'Two cups', from: SEXTON, threads: ['her', 'bell'], text: 'She came to see me the week before. She said, three will do, Walter. If you ring the other they will only stop the water and come and fetch me. We had tea. She washed up.' },
  { id: 'blunt', by: 'bottle', title: 'If you mean to', from: FERRY, threads: ['bell'], text: 'If you mean to ring it, go when they went: {plain}. The rope hangs down by the steeple still. You will feel it on the line. Then it is only a matter of counting properly, which nobody did.' },
  // Along the shore.
  { id: 'rings', by: 'shore', title: 'Rings for the clearing', from: 'Painted on a board at the quarry', threads: ['bell', 'water'], text: 'ONE: the upper farms are out.\nTWO: the lane is out.\nTHREE: all out. Close the gates.\nFOUR: somebody is missing. Hold the water, and go back.' },
  { id: 'hook', by: 'shore', title: 'The fourth hook', from: 'At the quarry', threads: ['bell'], text: 'Three chapel bells, hung in a frame out of the rain. The beam has four hooks. The fourth has never carried anything. There is still grease in the thread.' },
  { id: 'stone', by: 'shore', title: 'The last stone', from: 'Under the willow', threads: ['her'], text: 'The churchyard was brought up with everything else. The last stone in the row says MARGARET TULL and nothing below it. No dates. Somebody has planted mint.' },
  { id: 'mason', by: 'shore', title: 'The back of the stone', from: 'Under the willow', threads: ['her', 'still'], text: 'Pencil, on the back, where it does not show: “Paid in full. Told to wait for the second date. Still waiting. No hurry, she says.”' },
  { id: 'bench', by: 'shore', title: 'A brass plate', from: 'On the bench by the two pines', threads: ['count'], text: '“For the forty-one people of Lower Hobbing, who all came out.” Someone has started to scratch away one of the words, and thought better of it. The word is “all”.' },
  { id: 'box', by: 'shore', title: 'Next collection', from: 'The letterbox by the two pines', threads: ['still'], text: 'It has been painted this spring. The little card says: Next collection, tomorrow. Next delivery, Lower Hobbing, same day. The hinge has been oiled.' },
  { id: 'card', by: 'shore', title: 'Welcome home, M.', from: 'A card in the window of the house', threads: ['her', 'water'], text: 'The waterworks built this house for somebody. Nobody has ever lived in it. The key is still in its envelope, tied to the door handle with a bow.' },
  { id: 'form', by: 'shore', title: 'Form for rehousing', from: 'Behind the letter flap of the house', threads: ['her', 'water'], text: '“Name: M. Tull. Where would you like to live? (Anywhere, within reason.)” And under it, in a small neat hand: “Here, please. I have thought about it.”' },
  { id: 'report', by: 'shore', title: 'The official figures', from: 'Framed, in the pump house', threads: ['count', 'water'], text: '“Persons living in the valley, 41. Persons brought out, 41. Bells rung, 3.” The second 41 is in darker ink than the first. There is another number underneath it.' },
  { id: 'step', by: 'shore', title: 'Levels, once a year', from: 'A notebook in the pump house', threads: ['still', 'water'], text: 'All as expected. I also sound the doorstep of the last house in the lane, which nobody has asked me to do. No silt on it again this year. It has been swept.' },
  // The two places not on the map.
  { id: 'ladder', by: 'found', title: 'A ladder in the tree', from: 'Among the apple trees', threads: ['her', 'still'], text: 'A ladder, tied to the trunk with fresh string, and a basket half full. The handle has M.T. burned into it. The apples on top are still wet.' },
  { id: 'window', by: 'found', title: 'The last house in the lane', from: 'Past the last street lamp', threads: ['her', 'still'], text: 'Below the last lamp there is one more light, square, and yellow, and a long way down. A curtain moved. It was only somebody looking to see who it was.' },
  // What comes up in the trap.
  { id: 'jam', by: 'trap', title: 'Plum', from: 'In the trap, right way up', threads: ['still'], text: 'A jar, sealed with wax. The label says PLUM in a small neat hand, and the year. It is this year.' },
  { id: 'slate', by: 'trap', title: 'A slate', from: 'In the trap', threads: ['count'], text: 'A school slate. Somebody has counted on it in bundles of five, up to forty. Then there is a gap, and one more stroke, standing by itself.' },
  // From the ones that swim.
  { id: 'letter', by: 'fish', title: 'Delivered', from: 'Dropped by the Late Postman', threads: ['her', 'still'], text: '“Thank you for the flour. No, I am not lonely. I have the lane, and the choir on Thursdays, and you would be surprised who looks in. M.” The postmark is this year.' },
  // What people say once you show them something.
  { id: 'back', by: 'person', title: 'What Edie Wren saw', from: 'Told to you at the mill', threads: ['her', 'count'], text: '“She was at the back of the line till the turn in the lane. Then she put her basket down, patted me on the head, and went home. I was six. I said forty because it was forty.”' },
  { id: 'father', by: 'person', title: 'What Nell Pyke knows', from: 'Told to you at the boathouse', threads: ['still', 'her'], text: '“My father was the ferry. He never said who he took the flour to, and we never said we knew. She paid in plums. Still does.”' },
  { id: 'rule', by: 'person', title: 'What Mr Alder worked out', from: 'Told to you at the pump house', threads: ['bell', 'her'], text: '“Four bells and we would have had to stop the water. So she had him ring three. He always said he would ring the last one after, when it could not do any harm. When it would only be good manners.”' },
  // Afterwards.
  { id: 'end', by: 'end', title: 'Forty-one', from: 'On the water, by the steeple', threads: ['bell', 'count', 'her', 'still'], text: 'You rang the fourth bell. Somebody came out to see who it was. She counted you, and then she counted herself, and it came out right.' },
  { id: 'postcard', by: 'end', title: 'A postcard, sent', from: 'Postmarked this year', threads: ['her'], text: '“How kind of you to ring. I was never missing, you know. I always knew exactly where I was. But it is nice to be counted. Come for apples. Margaret Tull.”' },
];
export const page = (id: string): Page | undefined => PAGES.find((p) => p.id === id);

/** The sky on the day the valley emptied. Each lake has its own. */
export const LAST_TIME: Partial<Record<Time, string>> = {
  dawn: 'We were up before the birds. It was only just getting light and the grass soaked my socks.',
  dusk: 'It was the end of the day. The light was going and the bats had come out to look at us.',
  night: 'It was so late. I have never been allowed up that late, before or since, and I had to hold on to a coat.',
};
export const LAST_WEATHER: Partial<Record<Weather, string>> = {
  clear: 'Not a cloud. One could count every chimney in the valley, and see which of them was still smoking.',
  rain: 'It came straight down from start to finish. The ink on this page has run, so I am going by memory.',
  fog: 'Could not see my own boots. I had to take it on trust that there was a valley there at all.',
};

// ---- The shore ---------------------------------------------------------------

export type ShoreId = 'mill' | 'house' | 'quarry' | 'pines' | 'boathouse' | 'pump' | 'willow';
export type Who = 'pyke' | 'wren' | 'alder';
export interface Shore {
  name: string;
  /** Someone on foot can get here. */
  path?: boolean;
  who?: Who;
  /** The word on the button. */
  go: string;
  /** What you see before anything else, the first time. */
  first: string;
  /** Pages lying about, one a visit, in this order. A number waits for that many pages in the journal. */
  finds: readonly (readonly [string, number])[];
  /** For afterwards. One a visit, round and round. */
  idle: readonly string[];
  /** Once the bell has been rung. */
  after: string;
}
export const SHORES: Record<ShoreId, Shore> = {
  boathouse: { name: 'The boathouse', path: true, who: 'pyke', go: 'Go up to the hatch', first: 'Rope, corks, a kettle. A woman in an apron looks at your basket before she looks at you.', finds: [], idle: [], after: '' },
  willow: { name: 'The willow', path: true, go: 'Go ashore', first: 'A row of old stones under the branches. They have not always been here. There is no church.', finds: [['stone', 0], ['mason', 8]],
    idle: ['The branches come right down to the water. Something has been nesting in the reading glasses somebody left here.', 'The mint is doing well. Someone has been picking it.', 'Wren, Pyke, Alder, Hob, Tull. The same five names, over and over, in different hands.'], after: 'Fresh flowers on every stone but the last. The last one has a jam jar with a spoon in it.' },
  mill: { name: 'The mill', who: 'wren', go: 'Knock', first: 'The sails have stopped, but the washing is out. An old woman with a stick is already at the door.', finds: [], idle: [], after: '' },
  house: { name: 'The house', go: 'Go up to the door', first: 'Red door, white fence, clean windows. No smoke. The step has never been stood on.', finds: [['card', 0], ['form', 6]],
    idle: ['You look in. A table and one chair, with the shop labels still on.', 'Someone has cut the grass.', 'There is a doormat. It says nothing. It has never had to.'], after: 'The card in the window has been turned round. The back says: To let. Lake views.' },
  quarry: { name: 'The quarry', go: 'Go ashore', first: 'This is where the stone for the dam came from. Three bells hang in a frame against the rock.', finds: [['rings', 0], ['hook', 0]],
    idle: ['You touch the nearest bell. It has a very low opinion of being touched.', 'There are swifts nesting behind the board. They have learned to leave when you read aloud.', 'The wind goes through the bells and does not quite ring them.'], after: 'The empty hook has been taken down. Three hooks, three bells. It looks right, now that you see it.' },
  pines: { name: 'The two pines', go: 'Go ashore', first: 'A bench, a letterbox, and the best view of the lake there is. There has never been a road here.', finds: [['bench', 0], ['box', 4]],
    idle: ['You sit for a minute. From here the lake looks like somewhere you could walk down into.', 'You can hear something moving about inside the letterbox. Letters, probably.', 'A cone falls on the bench beside you, exactly where somebody would sit.'], after: 'The word has gone from the brass plate. Not scratched out. Polished, until it was not there.' },
  pump: { name: 'The pump house', who: 'alder', go: 'Knock', first: 'Everything is painted, labelled and swept. A man with a clipboard writes down that you have come.', finds: [], idle: [], after: '' },
};

export interface Person {
  name: string;
  /** In order, one a visit. Some of this is not true. */
  says: readonly string[];
  /** Then these, round and round. */
  idle: readonly string[];
  /** What each makes of a page. `gives` adds one to the journal. */
  shown: Record<string, { text: string; gives?: string }>;
  dunno: readonly string[];
  after: readonly string[];
  /** Lying about in the room. Handed over in the same way as a shore find. */
  finds: readonly (readonly [string, number])[];
}
export const PEOPLE: Record<Who, Person> = {
  pyke: {
    name: 'Nell Pyke',
    says: [
      '“I buy fish and sell rope. I do not buy the odd ones. You would only want them back.”',
      '“There was never anything down there. It was a big dip with some grass in it. People get ideas about lakes.”',
      '“If it is the old days you are after, ask at the pump house. He has it all written down. It is wrong, but it is written down.”',
      '“Edie at the mill was there when they filled it. She will tell you she cannot count. She can count.”',
    ],
    idle: ['“Kettle’s on. It is always on. Do not read anything into it.”', '“Mind the third board.”', '“You have caught the sun. Or something has.”', '“Quiet out there today? Good. Or not good. It depends what sort of quiet.”', '“I had a lady’s umbrella hanging there. It has gone again. She does bring it back.”'],
    shown: {
      loaf: { text: 'She reads it with her thumb over the name at the bottom, and then she puts the kettle on, although it is on.', gives: 'father' },
      fare: { text: 'She laughs. “A return. He always asked. He asked her every single time.”', gives: 'father' },
      jam: { text: '“That is a good year,” she says, and stops. There are eleven jars like it on the shelf behind her. She moves so that you cannot see the shelf.', gives: 'father' },
      letter: { text: '“Reading other people’s post,” she says. But she reads it too, and then she reads it again. “The choir is on Thursdays. Well.”' },
      photo: { text: '“That is my father with the moustache. That is Edie, there, with her eyes shut.” She does not say anything about the one who would not hold still.' },
      report: { text: '“Forty-one,” she says. “If he says so.”' },
      window: { text: '“You will want to row quietly along there,” she says, and then hears herself.' },
      stone: { text: '“I do the flowers,” she says. “All but one. She sees to her own.”' },
    },
    dunno: ['She holds it at arm’s length, and then nearer, and gives it back.', '“Not my department.”', '“I would dry that out, if I were you.”'],
    after: ['“I heard it. We all did. I have been half listening for that all my life.”', '“She was in this morning. For the umbrella.”', '“Same price as ever. Do not go thinking you are somebody.”'],
    finds: [],
  },
  wren: {
    name: 'Edie Wren',
    says: [
      '“Come in, come in, wipe your feet. I was born down there. No I was not. I was born at the hospital.”',
      '“I was never any good at sums. You can ask anybody. Ask Miss. She is dead.”',
      '“They took the bells to the quarry. You should go and count those. I find it relaxing.”',
      '“Everybody came out. We all say so. We say it the same way, have you noticed that? With the same words.”',
    ],
    idle: ['“Stay for a biscuit. There is one each. There is always one over.”', '“The mill has not turned since. There is nobody down there to grind for. Well. A small amount.”', '“I still count people on to buses. Force of habit.”', '“When the lake is flat you can hear someone beating a carpet.”'],
    shown: {
      counted: { text: 'She holds the page for a long time. “That is my writing,” she says. “I had beautiful writing.” Then she tells you.', gives: 'back' },
      slate: { text: 'She rubs the last stroke with her thumb, and it does not come off. “I went back and put that one in after,” she says, and tells you the rest.', gives: 'back' },
      photo: { text: '“Do not count them,” she says. You have already counted them. “Oh, all right,” she says.', gives: 'back' },
      bench: { text: '“I got as far as the A,” she says. “Then I thought, it is not the bench’s fault.”' },
      when: { text: '“He held on to that rope till his hands were white. I thought he was going to ring it. I wanted him to.”' },
      candles: { text: '“Mine blew out,” she says. “She lit it again for me off hers, and then she went the other way.”', gives: 'back' },
      ladder: { text: '“The Bramleys! Are they ready?” She is halfway to the cupboard for a bag before she sits down again.' },
      letter: { text: '“Such a lot of people look in,” she reads. “She never could stand a fuss.”' },
      rings: { text: '“Yes,” she says. “Miss made us learn it. One, farms. Two, lane. Three, all out.” She stops there, and looks at you, and waits.' },
    },
    dunno: ['She finds her glasses. They are the wrong ones. “Very nice,” she says.', '“My brother would have known. He knew nothing, but he would have said something.”', '“Read it to me.” You do. She shakes her head.'],
    after: ['“Forty-one,” she says at the door, before you can speak. “I got forty-one.”', '“I slept right through, the night after. I have not done that since I was six.”', '“One biscuit each,” she says. “It came out right.”'],
    finds: [],
  },
  alder: {
    name: 'Mr Alder',
    says: [
      '“Forty-one in, forty-one out. My grandfather signed it. I have the paper on the wall, if you would care to look.”',
      '“There is no current, no monster, and no light. I am asked about the light. It is a reflection.”',
      '“People will tell you there were four bells. There were four hooks. I admit there were four hooks.”',
      '“You need two things to know when something happened. The hour and the weather. Nobody ever writes both on the same page.”',
    ],
    idle: ['“Level is steady. It goes down half an inch on Mondays. I put it down to washing day. I mean I have written that down. As a joke.”', '“I do not swim.”', '“You may look at the dial. It does not do anything. It is reassuring.”', '“If a lamp is lit below the surface it is not, technically, my lamp.”'],
    shown: {
      gates: { text: '“He had finished ringing,” Mr Alder reads. He takes his hat off. “He did not say he had finished counting, did he?” It takes him a while, but he gets there.', gives: 'rule' },
      tea: { text: 'He reads it standing up and then he reads it sitting down. “So it was not a mistake,” he says. “I have been so worried it was a mistake.”', gives: 'rule' },
      candles: { text: '“Forty handed in,” he says. “I see. Then the figure underneath…” He looks at the frame on the wall. He looks away again.', gives: 'rule' },
      report: { text: '“That is a perfectly good forty-one,” he says, standing in front of it.' },
      form: { text: '“Anywhere within reason,” he reads. “It was perfectly within reason. That was always the difficulty.”' },
      card: { text: '“I cut the grass there,” he says. “It is on my list. I do not know who put it on my list. It is my handwriting.”' },
      step: { text: '“That is a private notebook,” he says. He is not cross. “One has to put it down somewhere.”' },
      rings: { text: '“Regulation signal,” he says. “Three for close. If there had been a fourth we should have had to leave them open. It would have cost a fortune. She would have known that.”', gives: 'rule' },
      sky: { text: '“That is the weather, then,” he says. “If you had the hour as well, you would have the whole of it.”' },
      when: { text: '“That is the hour, near enough,” he says. “If you had the weather as well, you would have the whole of it.”' },
    },
    dunno: ['He looks for somewhere to file it.', '“I could not comment on that.”', '“That is not on the approved list of documents,” he says, quite kindly.'],
    after: ['The frame has gone from the wall. There is a paler patch. “I am having it corrected,” he says.', '“I have entered it as: bell, one, late.”', '“The light,” he says, “is not a reflection.”'],
    finds: [['report', 0], ['step', 5]],
  },
};

/** What pulling the rope a number of times brings. Four is not here. */
export const RUNG: Record<number, string> = {
  1: 'One. Away up the hill, where the farms were, a dog barks and is told to stop.',
  2: 'Two. Under the boat, all down the lane, doors close.',
  3: 'Three. That is what he rang. Everything goes on exactly as it has.',
};
export const RUNG_MANY = 'The rope goes slack, the way a person does when you have gone on too long.';
export const ROPE = { feel: 'That is not a fish. It is a rope.', how: '(Hold to pull. Let go. Stop when you are done.)', near: 'Something hangs straight down past the line. It does not want pulling. Not yet, or not now.' };

/** The end, said a line at a time: seconds from the last stroke. */
export const FINALE: readonly (readonly [number, string])[] = [
  [1.5, 'Four.'],
  [6.5, 'It goes all the way across the water, and up the hill, and comes back.'],
  [13, 'Nobody shuts any gates.'],
  [18.5, 'Under the boat, all down the lane, the lamps are coming on.'],
  [26, 'Somebody is rowing this way. They are in no hurry.'],
  [35, 'They stop, a little way off, and hold up a light to see who it is.'],
  [43, 'She points at you. One.\nShe points at herself. Two.'],
  [51, 'She nods, as if that had come out right.'],
  [58, 'Then she turns the boat round, and goes home.'],
];
export const FINALE_ENDS = 68;

// ---- Notes on the dock ---------------------------------------------------------

/** One small new thing for each time you come back. Each is seen once. */
export const DOCK: readonly string[] = [
  'Someone has straightened your bucket.', 'Wet footprints, as far as the lamp and back again. Small, and in no hurry.', 'A heron feather, stuck upright between two boards.', 'Your mug has been washed.',
  'There is an apple on the post. There are no apple trees round here.', 'The lamp has been filled. You did not fill it.', 'A paper boat, tied up very properly to the ladder.', 'Someone has been mending the third board. They have left the hammer.',
  'A line of snail shells, in order of size.', 'The rope has been coiled the other way round.', 'A small knitted hat, on the post. It fits the post.', 'Three corks and a button, in a saucer.', 'It smells of toast. There is no toast.',
  'Somebody has written a sum in the dust on the tackle tin, and got it right.', 'A clothes peg, holding nothing.', 'A teaspoon. It is not one of yours.', 'The moon has left a tidemark on the boards.', 'One glove. On the inside it says: the other one is quite happy.',
  'Your float has been painted while you were out. The same colour, only neater.', 'A folded newspaper. The crossword has been done, except for one across.', 'Somebody has oiled the lamp hook. It used to squeak. You rather miss it.', 'A saucer of milk, empty. You do not have a cat.',
];
export const DOCK_FIRST = 'From Nell Pyke, boathouse: I buy fish. Also there is a boat drifted in here that nobody has asked for. There is a path, if you keep the water on your right.';
export const DOCK_AFTER = 'A light, out on the water, where there did not use to be one. It is there every night now. It is somebody’s window.';
