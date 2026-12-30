/*
 * SPOILERS. The whole story, as the player finds it. Plan and reasons: spoilers/story.md.
 * Every page has to make sense on its own, whenever it turns up.
 */
import type { Needs, Time, Weather } from './world';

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
  { id: 'gates', by: 'bottle', title: 'Gates closed', from: SURVEY, threads: ['bell', 'water'], text: 'Three rings from the chapel, which is the signal. Gates closed. For the record I asked the sexton, had he finished? He replied that he had finished ringing. Entered as: yes.' },
  { id: 'candles', by: 'bottle', title: 'Forty-one candles', from: SEXTON, threads: ['count', 'still'], text: 'Candles for the walk up the hill, one each: forty-one. Candles handed in at the top: forty. Entered the other as lost, one penny. For next year, order forty-one again.' },
  { id: 'loaf', by: 'bottle', title: 'For the ducks', from: FERRY, threads: ['still'], text: 'Flour, one bag. Lamp oil, one can. White thread. Rowed out full and rowed home empty, first of every month. Told the wife it is for the ducks. Must think of something better. Ducks do not need lamp oil.' },
  { id: 'when', by: 'bottle', title: 'The Day We Left', from: CHILD, threads: ['bell'], text: '{time} We stood on the bank and nobody talked. The sexton rang one, and a bit later two, and a bit later three. Then he did not let go of the rope for ages.' },
  { id: 'fare', by: 'bottle', title: 'First fare', from: FERRY, threads: ['her'], text: 'First fare on the new water, the Tuesday after. One lady, one basket. Single or return? Return, she said, she had only come up for thread. No charge.' },
  { id: 'rope', by: 'bottle', title: 'A long rope', from: SEXTON, threads: ['bell'], text: 'They have had the bells out of the chapel, all but the one, which I left up on a good long rope. It wants ringing properly some day: one, two, three and the one I owe. Same sort of day as that day, or it will not carry. I have tried.' },
  { id: 'sky', by: 'bottle', title: 'Conditions on the day', from: SURVEY, threads: ['bell', 'water'], text: 'The clearing of the valley. {weather} Three rings, heard by all. Everyone went on standing there, facing the chapel, for rather longer than was necessary.' },
  { id: 'photo', by: 'bottle', title: 'Everybody, on the chapel steps', from: 'A photograph, curling at the edges', threads: ['count', 'her'], text: 'The whole village in its best hats, squinting. On the back are all the names in pencil, very neat. Beside the one at the end of the back row, who is mostly a blur: M. Tull, would not hold still.' },
  { id: 'tea', by: 'bottle', title: 'Two cups', from: SEXTON, threads: ['her', 'bell'], text: 'She came to see me the week before. Three will do, Walter, she said, and you can owe me the other. I said people would notice. She said no, they would write down whatever they were told. We had tea. She washed up.' },
  { id: 'blunt', by: 'bottle', title: 'If you mean to', from: FERRY, threads: ['bell'], text: 'If you mean to ring it, go when they went: {plain}. Fish by the steeple, with a light on the hook, because it is dark down there and the rope is a long way in. Then start from one and go right through. Do not stop where he did.' },
  // Along the shore.
  { id: 'rings', by: 'shore', title: 'Rings for the clearing', from: 'Painted on a board at the quarry', threads: ['bell', 'water'], text: 'ONE RING: the upper farms are out.\nTWO RINGS: the lane is out.\nTHREE RINGS: all out. Close the gates.\nFOUR RINGS: somebody is missing. Open the gates, and go back.' },
  { id: 'hook', by: 'shore', title: 'The fourth hook', from: 'At the quarry', threads: ['bell'], text: 'Three chapel bells, brought up before the water and hung in a frame out of the rain. The beam was made with four hooks. The last one is as clean as the day it went in.' },
  { id: 'stone', by: 'shore', title: 'The last stone', from: 'Under the willow', threads: ['her'], text: 'The churchyard was brought up with everything else. The last stone in the row says MARGARET TULL and nothing below it. No dates. Somebody has planted mint.' },
  { id: 'mason', by: 'shore', title: 'The back of the stone', from: 'Under the willow', threads: ['her', 'still'], text: 'Pencil, on the back, where it does not show: “Paid in full. Told to wait for the second date. Still waiting. No hurry, she says.”' },
  { id: 'bench', by: 'shore', title: 'A brass plate', from: 'On the bench by the two pines', threads: ['count'], text: '“For the forty-one people of Lower Hobbing, who all came out.” Someone has started to scratch away one of the words, and thought better of it. The word is “all”.' },
  { id: 'box', by: 'shore', title: 'Next collection', from: 'The letterbox by the two pines', threads: ['still'], text: 'A letterbox, with no road to it and no house to go with it. The little card says: Next collection, tomorrow. Next delivery, Lower Hobbing, same day.' },
  { id: 'card', by: 'shore', title: 'Welcome home, M.', from: 'A card in the window of the house', threads: ['her', 'water'], text: 'The waterworks built this house for somebody. Nobody has ever lived in it. The key is still in its envelope, tied to the door handle with a bow.' },
  { id: 'form', by: 'shore', title: 'Form for rehousing', from: 'Behind the letter flap of the house', threads: ['her', 'water'], text: '“Name: M. Tull. Where would you like to live? (Anywhere, within reason.)” And under it, in a small neat hand: “Here, please. I have thought about it.”' },
  { id: 'report', by: 'shore', title: 'The official figures', from: 'Framed, in the pump house', threads: ['count', 'water'], text: '“Persons living in the valley, 41. Persons brought out, 41. Bells rung, 3.” The second 41 is in darker ink than the first. There is another number underneath it.' },
  { id: 'step', by: 'shore', title: 'Levels, once a year', from: 'A notebook in the pump house', threads: ['still', 'water'], text: 'All as expected. I also sound the doorstep of the last house in the lane, which nobody has asked me to do. No silt on it again this year. It has been swept.' },
  // The two places not on the map.
  { id: 'ladder', by: 'found', title: 'A ladder in the tree', from: 'Among the apple trees', threads: ['her', 'still'], text: 'A ladder, tied to the trunk, and a basket half full. The handle has M.T. burned into it. The apples on top are still wet.' },
  { id: 'window', by: 'found', title: 'The last house in the lane', from: 'Past the last street lamp', threads: ['her', 'still'], text: 'Below the last lamp there is one more light, square and yellow, a long way down. A curtain moved. Then it was pulled straight again.' },
  // What comes up in the trap.
  { id: 'jam', by: 'trap', title: 'Plum', from: 'In the trap, right way up', threads: ['still'], text: 'A jar, sealed with wax. The label says PLUM and gives the date. It was made a week ago last Thursday.' },
  { id: 'slate', by: 'trap', title: 'Hymns for Thursday', from: 'On a slate, in the trap', threads: ['still'], text: 'Three hymn numbers in chalk, in one hand, and under them in a different one: NOT the long one again please. The chalk has not run at all.' },
  // From the ones that swim.
  { id: 'letter', by: 'fish', title: 'Delivered', from: 'Dropped by the Late Postman', threads: ['her', 'still'], text: '“Thank you for the flour. No, I am not lonely. I have the lane, and the choir on Thursdays, and you would be surprised who looks in. M.” The stamp is one of the new ones.' },
  // What people say once you show them something.
  { id: 'back', by: 'person', title: 'What Edie Wren saw', from: 'Told to you at the mill', threads: ['her', 'count'], text: '“She was at the back of the line till the turn in the lane. Then she gave me an apple, patted me on the head, and went home. I was six. I said forty because it was forty.”' },
  { id: 'father', by: 'person', title: 'What Nell Pyke knows', from: 'Told to you at the boathouse', threads: ['still', 'her'], text: '“My father was the ferry. He never said who the flour was for, and we never said we knew. She paid in plums. It is me that rows it out now.”' },
  { id: 'rule', by: 'person', title: 'What Mr Alder had read', from: 'Told to you at the pump house', threads: ['bell', 'her'], text: '“It is in my grandfather’s diary. Three rings, and they shut the gates. Four, and they would have had to open them and go down and look. So she had the sexton ring three. He meant to go back and ring it right through, all four, once it could do no harm.”' },
  // Afterwards.
  { id: 'end', by: 'end', title: 'Forty-one', from: 'On the water, by the steeple', threads: ['bell', 'count', 'her', 'still'], text: 'You rang it right through, all four. Somebody came out to see who it was. She counted you, and then she counted herself, and it came out right.' },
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
  willow: { name: 'The willow', path: true, go: 'Go ashore', first: 'A row of old stones under the branches. They have not always been here. There is no church.', finds: [['stone', 0], ['mason', 10]],
    idle: ['The branches come right down to the water. Something has been nesting in the reading glasses somebody left here.', 'The mint is doing well. Someone has been picking it.', 'Wren, Pyke, Alder, Hob, Tull. The same five names, over and over, in different hands.'], after: 'Fresh flowers on every stone but the last. The last one has a jam jar with a spoon in it.' },
  mill: { name: 'The mill', who: 'wren', go: 'Say hello', first: 'The sails have stopped, but the washing is out. An old woman with a stick is already at the door.', finds: [], idle: [], after: '' },
  house: { name: 'The house', go: 'Go up to the door', first: 'Red door, white fence, clean windows. No smoke. The step has never been stood on.', finds: [['card', 0], ['form', 9]],
    idle: ['You look in. A table and one chair, with the shop labels still on.', 'Someone has cut the grass.', 'There is a doormat. It says nothing. It has never had to.'], after: 'The card in the window has been turned round. The back says: To let. Lake views.' },
  quarry: { name: 'The quarry', go: 'Go ashore', first: 'This is where the stone for the dam came from. Three bells hang in a frame against the rock.', finds: [['rings', 0], ['hook', 0]],
    idle: ['You touch the nearest bell. It has a very low opinion of being touched.', 'There are swifts nesting behind the board. They have learned to leave when you read aloud.', 'The wind goes through the bells and does not quite ring them.'], after: 'The empty hook has been taken down. Three hooks, three bells. It looks right, now that you see it.' },
  pines: { name: 'The two pines', go: 'Go ashore', first: 'A bench, a letterbox, and the best view of the lake there is. There has never been a road here.', finds: [['bench', 0], ['box', 4]],
    idle: ['You sit for a minute. From here the lake looks like somewhere you could walk down into.', 'You can hear something moving about inside the letterbox. Letters, probably.', 'A cone falls on the bench beside you, exactly where somebody would sit.'], after: 'The word has gone from the brass plate. Not scratched out. Polished, until it was not there.' },
  pump: { name: 'The pump house', who: 'alder', go: 'Say hello', first: 'Everything is painted, labelled and swept. A man with a clipboard writes down that you have come.', finds: [], idle: [], after: '' },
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
  /** Said instead, to someone who has not seen enough yet for the real answer. */
  soon: string;
  /** How many pages is enough. */
  ready: number;
  after: readonly string[];
  /** And then these, for good. Nobody pretends any more. */
  now: readonly string[];
  /** When they have said enough for now. */
  busy: readonly string[];
  /** Lying about in the room. Handed over in the same way as a shore find. */
  finds: readonly (readonly [string, number])[];
}
export const PEOPLE: Record<Who, Person> = {
  pyke: {
    name: 'Nell Pyke',
    busy: ['“I have a shelf to see to,” she says. “It will not be long.”', '“Come back when you have caught something. I talk better with my hands full.”', 'She is counting corks, and holds up a finger. It is a long count.'],
    says: [
      '“I buy fish and sell rope. I do not buy the odd ones. You would only want them back.”',
      '“There was never anything down there. It was a big dip with some grass in it. People get ideas about lakes.”',
      '“If it is the old days you are after, ask at the pump house. He has it all written down. It is wrong, but it is written down.”',
      '“Edie at the mill was there when they filled it. She will tell you she cannot count. She can count.”',
    ],
    idle: ['“Kettle’s on. It is always on. Do not read anything into it.”', '“Mind the third board.”', '“You have caught the sun. Or something has.”', '“Quiet out there today? Good. Or not good. It depends what sort of quiet.”', '“I had a lady’s umbrella hanging there. It has gone again. She does bring it back.”'],
    shown: {
      counted: { text: '“Edie’s,” she says at once. “She got a prize for handwriting. She did not get one for sums, and she ought to have.”' },
      gates: { text: '“That would be old Mr Alder, the grandfather. He wrote everything down. He once wrote down that he had had a nice time.”' },
      candles: { text: '“A penny! He never let it go, either. He used to look at people’s candles.”' },
      rope: { text: '“I sold him that rope,” she says. “Well. My father did. It was a good deal more rope than you need for a bell.”' },
      tea: { text: '“She washed up at everybody’s,” says Nell. “You could not stop her.”' },
      hook: { text: '“I offered him a fourth one, second-hand,” she says. “He went quite pale.”' },
      card: { text: '“Such a waste. Two bedrooms and a dry cellar.” She thinks about it. “I suppose it was the dry that put her off.”' },
      form: { text: '“She did ask me what ‘within reason’ meant,” says Nell, and then goes to see to something in the back.' },
      box: { text: '“I use it,” she says. “You get a reply by the Friday.”' },
      slate: { text: '“I row them out new chalk at Christmas,” she says. “I mean I row out. At Christmas.”' },
      ladder: { text: '“That is my ladder,” she says. “I did wonder.”' },
      end: { text: 'She reads it twice. “Well, now,” she says, and gets out the good biscuits.' },
      postcard: { text: '“You have been asked to tea,” says Nell. “I should take a cardigan.”' },
      loaf: { text: 'She reads it with her thumb over the name at the bottom, and then she puts the kettle on, although it is on.', gives: 'father' },
      fare: { text: 'She laughs. “Thread. It was always thread. You would not think one person could need so much.”', gives: 'father' },
      jam: { text: 'She holds it up to the light. “Too much sugar again,” she says, and stops. There are eleven jars like it on the shelf behind her. She moves so that you cannot see the shelf.', gives: 'father' },
      letter: { text: '“Reading other people’s post,” she says. But she reads it too, and then she reads it again. “The choir is on Thursdays. Well.”' },
      photo: { text: '“That is my father with the moustache. That is Edie, there, with her eyes shut.” She does not say anything about the one who would not hold still.' },
      report: { text: '“Forty-one,” she says. “If he says so.”' },
      window: { text: '“You will want to row quietly along there,” she says, and then hears herself.' },
      stone: { text: '“I do the flowers,” she says. “All but one. She sees to her own.”' },
    },
    soon: '“I might know something about that,” she says. “I might not. You have not been here long.”', ready: 5,
    dunno: ['She holds it at arm’s length, and then nearer, and gives it back.', '“Not my department.”', '“I would dry that out, if I were you.”', '“People will write on anything.”', 'She turns it over to see if there is a price on the back.'],
    after: ['“I heard it. We all did. I have been half listening for that all my life.”', '“She was in this morning. For the umbrella.”', '“Same price as ever. Do not go thinking you are somebody.”'],
    now: ['“She pays in jam. I have told her we take coins. I have eleven jars.”', '“I do the first of the month in daylight now,” says Nell. “My back is much better for it.”', '“She says you sing. I said I had heard.”', '“White thread is out of stock. You know who to blame.”', '“Dad would have liked that. He would have said the bell was a bit flat.”', '“She wanted to know what a bus was like. We went to the end of the line and back. She said it was very dry.”'],
    finds: [],
  },
  wren: {
    name: 'Edie Wren',
    busy: ['“I must get the washing in,” she says, looking at the sky. “Come again. Come tomorrow, or later on.”', '“That is all I can think of. There will be more. There always is, about three in the morning.”', 'She has nodded off. You turn down the lamp.'],
    says: [
      '“Come in, come in, wipe your feet. I was born down there. No I was not. I was born at the hospital.”',
      '“I was never any good at sums. You can ask anybody. Ask Miss. She is dead.”',
      '“They took the bells to the quarry. You should go and count those. I find it relaxing.”',
      '“Everybody came out. We all say so. We say it the same way, have you noticed that? With the same words.”',
    ],
    idle: ['“Stay for a biscuit. There is one each. There is always one over.”', '“The mill has not turned since. There is nobody down there to grind for. Well. A small amount.”', '“I still count people on to buses. Force of habit.”', '“When the lake is flat you can hear someone beating a carpet.”'],
    shown: {
      counted: { text: 'She holds the page for a long time. “That is my writing,” she says. “I had beautiful writing.” Then she tells you.', gives: 'back' },
      slate: { text: '“They always did go on,” she says. “You could hear it through the floor. You can.”' },
      photo: { text: 'She finds the blur at the end of the back row without having to look for it. “Oh, all right,” she says.', gives: 'back' },
      bench: { text: '“I got as far as the A,” she says. “Then I thought, it is not the bench’s fault.”' },
      gates: { text: '“You could hear them shut,” she says. “All round the hill. Like somebody putting down a very big book.”' },
      loaf: { text: '“Ducks!” says Edie, and has to sit down. “Oh, bless him. Ducks.”' },
      fare: { text: '“White thread,” she says. “She did all our hems. She did mine that morning. I have still got it.”' },
      rope: { text: '“I should think it is a long one,” she says. “It has got a long way to come.”' },
      tea: { text: '“They were great friends,” says Edie. “He took his hat off to the lake every day until he died. People thought it was a tic.”' },
      hook: { text: '“I counted those,” she says. “Three and a gap. I find I count the gap.”' },
      stone: { text: '“That was the mason’s idea,” she says. “He did not like to leave her out. Nobody could think what to put underneath.”' },
      card: { text: '“I used to go and look through that window when I was small,” she says. “I thought if I looked long enough somebody would have moved in.”' },
      report: { text: '“That is not my number,” says Edie. She says it quite kindly, to the number.' },
      box: { text: '“Oh, the post is very good up there. It is better than here.”' },
      jam: { text: '“Do not give me that, I shall only eat it,” she says, and holds on to it.' },
      window: { text: '“Third on the left, past the pump,” she says straight away. “There was always a cat on that sill.”' },
      end: { text: 'She does not read it. She looks at you, and holds up one finger, and then another, and then she has to find her handkerchief.' },
      postcard: { text: '“Apples,” says Edie. “She gave me one that day. I have been meaning to say thank you.”' },
      when: { text: '“He held on to that rope till his hands were white. I thought he was going to ring it. I wanted him to.”' },
      candles: { text: '“She held mine for me while I did my shoe up,” she says. “Then she gave it back, and went the other way.”', gives: 'back' },
      ladder: { text: '“The Bramleys! Are they ready?” She is halfway to the cupboard for a bag before she sits down again.' },
      letter: { text: '“Such a lot of people look in,” she reads. “She never could stand a fuss.”' },
      rings: { text: '“Yes,” she says. “Miss made us learn it. One, farms. Two, lane. Three, all out.” She stops there, and looks at you, and waits.' },
    },
    soon: 'She reads it, and looks at you, and folds it up small. “Ask me again when you have a few more of these,” she says.', ready: 8,
    dunno: ['She finds her glasses. They are the wrong ones. “Very nice,” she says.', '“My brother would have known. He knew nothing, but he would have said something.”', '“Read it to me.” You do. She shakes her head.', 'She holds it up to the window, in case there is more of it on the other side.', '“That was after my time,” she says. “Or before it. One of the two.”'],
    after: ['“Forty-one,” she says at the door, before you can speak. “I got forty-one.”', '“I slept right through, the night after. I have not done that since I was six.”', '“One biscuit each,” she says. “It came out right.”'],
    now: ['“She does my hems again,” says Edie. “She says I have got no taller.”', '“I count people on to buses and it comes out right. I had no idea it could be so boring.”', '“She told me what she wanted the walk home for. It was the cat.”', '“I sent the exercise book back to the school. I have asked them to mark it again.”', '“Thursdays I open the window and sing along. The dog next door has asked to join.”', '“Six years old,” she says, “and I was right.” She cuts you a very large slice of something.'],
    finds: [],
  },
  alder: {
    name: 'Mr Alder',
    busy: ['“I have a reading to take,” he says. “They do not take themselves. I have asked.”', '“That will be all for the present,” says Mr Alder, and writes down that it is.', 'He is up a ladder. He waves the clipboard, which is not easy, up a ladder.'],
    says: [
      '“Forty-one in, forty-one out. My grandfather signed it. I have the paper on the wall, if you would care to look.”',
      '“There is no current, no monster, and no light. I am asked about the light. It is a reflection.”',
      '“People will tell you there were four bells. There were four hooks. I admit there were four hooks.”',
      '“You need two things to know when something happened. The hour and the weather. Nobody ever writes both on the same page.”',
    ],
    idle: ['“Level is steady. It goes down half an inch on Mondays. I put it down to washing day. I mean I have written that down. As a joke.”', '“I do not swim.”', '“You may look at the dial. It does not do anything. It is reassuring.”', '“If a lamp is lit below the surface it is not, technically, my lamp.”'],
    shown: {
      gates: { text: '“He had finished ringing,” Mr Alder reads. He takes his hat off. “He did not say he had finished counting, did he?” He goes to a drawer and is gone for some time.', gives: 'rule' },
      tea: { text: 'He reads it standing up and then he reads it sitting down. “So it is true,” he says. “It is in the diary. I had hoped it was only in the diary.”', gives: 'rule' },
      candles: { text: '“Forty handed in,” he says. “I see. Then the figure underneath…” He looks at the frame on the wall, and then he unlocks a drawer.', gives: 'rule' },
      report: { text: '“That is a perfectly good forty-one,” he says, standing in front of it.' },
      counted: { text: '“A child’s exercise,” he says. “With respect, she was six.” He gives it back, and then he asks to see it again.' },
      loaf: { text: '“Lamp oil,” he says. He looks out of the window, at the part of the lake that is not a reflection. “How much lamp oil?”' },
      fare: { text: '“There was no ferry licence issued for a Tuesday,” he says. It seems to be all he can think of to say.' },
      rope: { text: '“The same sort of day,” he reads. “The hour and the weather. Well, that is only good practice.”' },
      photo: { text: 'He counts them. You can see his lips move. He gets to the end of the back row and stops.' },
      hook: { text: '“I oil it,” says Mr Alder. “It is on my list. I have never liked to ask why.”' },
      stone: { text: '“One cannot file a stone with no dates,” he says. “It has been in my tray since I started.”' },
      bench: { text: '“Vandalism,” he says. Then he says, “Only the one word?”' },
      box: { text: '“That box was taken out of service before I was born,” he says. “I post my mother’s birthday card in it. It has never been late.”' },
      window: { text: '“How far down?” he says, and gets out a pencil, and does not write anything.' },
      letter: { text: '“This has been correctly stamped,” he says at last.' },
      end: { text: 'He fetches the good pen. He crosses something out, and writes something in, and blots it. “There,” he says.' },
      postcard: { text: '“She does not say what time,” he says. “One would not like to be early.” He has already found his coat.' },
      form: { text: '“Anywhere within reason,” he reads. “It was perfectly within reason. That was always the difficulty.”' },
      card: { text: '“I cut the grass there,” he says. “It is on my list. I do not know who put it on my list. It is my handwriting.”' },
      step: { text: '“That is a private notebook,” he says. He is not cross. “One has to put it down somewhere.”' },
      rings: { text: '“That is the regulation signal,” he says. “Nobody has ever needed the last line.” He does not sound sure. He unlocks a drawer.', gives: 'rule' },
      sky: { text: '“That is the weather, then,” he says. “If you had the hour as well, you would have the whole of it.”' },
      when: { text: '“That is the hour, near enough,” he says. “If you had the weather as well, you would have the whole of it.”' },
    },
    soon: '“I should want to see that alongside some others,” he says. “One piece of paper is not a finding. Bring me a dozen.”', ready: 12,
    dunno: ['He looks for somewhere to file it.', '“I could not comment on that.”', '“That is not on the approved list of documents,” he says, quite kindly.', '“I shall make a note that you showed me that.” He does.', 'He holds it by the corners, as if it might be wet. It usually is.'],
    after: ['The frame has gone from the wall. There is a paler patch. “I am having it corrected,” he says.', '“I have entered it as: rung, late.”', '“The light,” he says, “is not a reflection.”'],
    now: ['He is painting a new number on something. He will not say what it is until it is dry.', '“I have ordered forty-one candles,” he says. “We shall need them all.”', '“The gates are the same. I check them daily. I have started saying good evening to them.”', '“I have opened a file for her. She has asked me to put it back.”', '“I went to the willow with my good pen,” he says. “Then I thought better of it, and did some weeding.”', '“It leaks, a little,” says Mr Alder, of the dam. “I find I do not mind as much as I did.”'],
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
export const ROPE = { feel: 'That is not a fish. It is a rope.', how: '(Hold to pull. Let go. Stop when you are done.)', dark: 'A rope brushes past the line, going down. The end of it is somewhere in the dark. You would want something burning down there to find it by: a flame, if there is such a thing, that does not mind the water.', soon: 'Something long and slack brushes the line, going down, and does not stop. You have come on the right sort of day for it, whatever it is. Somebody on the shore might know.', near: 'Something hangs straight down past the line, and hangs quite slack. This is not the sort of day for it.' };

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
/** Once she knows there is somebody up there. */
export const DOCK_M: readonly string[] = [
  'A bag of apples, and a note in a small neat hand: These are the cookers. Do not eat them raw, however hungry. M.', 'Pinned with a thimble: I have mended your net. It was only the one hole but it was a big one. M.', 'Your hat is on the post, darned. You had not noticed that it was gone.',
  'A jar of plum. The label says: Better than last year. M.', 'A note: You were singing on Wednesday. We could all hear. Second verse goes up at the end, not down. M.', 'A note: The big one with the whiskers is called Arthur. He would never say. M.',
  'Two chairs on the dock. One of them is wet.', 'A note: Edie came. She brought biscuits. One each, and it came out right. M.', 'A note: If you drop a line on Thursday, not before nine, it catches on the altos. M.', 'A hymn sheet, dry. Somebody has put your name on the back, under all the others.',
];
/** Afterwards she asks for things. One at a time, and there is always another. */
export interface Ask { text: string; fish: string; min?: number; day?: Needs; thanks: string }
export const ASKS: readonly Ask[] = [
  { fish: 'rudd', day: { time: 'dusk' }, text: 'If you are not busy, would you catch a Reed Rudd, about dusk? You need not bring it. Let it go and I shall see it come past. M.', thanks: 'It came past at ten to. Red as anything. Thank you. M.' },
  { fish: 'loaf', min: 1.8, text: 'There is a Loaf Chub who says he is over 1.8 kilos. I said he was not. Would you weigh him? M.', thanks: 'I have apologised to the chub. He was very good about it. M.' },
  { fish: 'bream', day: { time: 'dawn' }, text: 'Somebody goes over my roof at dawn. I think it is a Copper Bream. Catch me one at dawn and I shall know. M.', thanks: 'That was him. I have put out a saucer. M.' },
  { fish: 'gutter', text: 'The gutter is blocked again. You want a Gutter Char for that, and they only come out in the rain. M.', thanks: 'All clear. It was a nest. I have put it back. M.' },
  { fish: 'minnow', day: { weather: 'fog' }, text: 'Nine Dock Minnows went out in the fog and eight came home. Could you look? You will need the fog. M.', thanks: 'Nine. I counted them twice. One does. M.' },
  { fish: 'carp', min: 4.6, text: 'The Allotment Carp has had my beans. He was four and a half kilos before. I should like to know what he is now. M.', thanks: 'Yes. The difference is exactly my beans. M.' },
  { fish: 'lantern', day: { spot: 'chapel' }, text: 'The choir cannot see the music. One Lantern Perch over the Drowned Chapel would do it, at night, when we practise. M.', thanks: 'We got as far as the third verse. The altos cried, but they do. M.' },
  { fish: 'trout', day: { time: 'day', weather: 'clear' }, text: 'Nobody has seen the Sunday Trout since Sunday. Try a clear day, in the middle of it. M.', thanks: 'It was Sunday again. I ought to have looked. M.' },
  { fish: 'pike', min: 7, text: 'If you meet a Drift Pike over seven kilos, he has my hat. M.', thanks: 'He says it suits him. I am sorry to say it does. M.' },
  { fish: 'breath', text: 'Something keeps breathing on my windows. I believe it is a Breath Smelt. They come with the fog. M.', thanks: 'I can see out again. Hello. M.' },
  { fish: 'bootlace', day: { time: 'night' }, text: 'I have one bootlace. You will see where this is going. After dark is best for a Bootlace Eel. M.', thanks: 'A pair. I have been to the end of the lane and back, just to walk on them. M.' },
  { fish: 'ruffe', day: { weather: 'storm' }, text: 'The Grumble Ruffe is frightened of thunder, and would never tell you so. If you are out in a storm, see that he is all right. M.', thanks: 'He says he was only passing. He says thank you. He did not say it like that. M.' },
  { fish: 'moonplate', text: 'I am one plate short, and there are six of us on Friday. A Moonplate would do. You will need a full moon to see it by. M.', thanks: 'Six plates. You could make it seven, if you liked. M.' },
  { fish: 'parson', min: 2.2, text: 'The Parson Tench says he does not know what became of the harvest supper. If he is over 2.2 kilos, he does. M.', thanks: 'He has offered to say a few words about it. Quite long ones. M.' },
  { fish: 'cousin', text: 'The Cousin has been staying. He said a week. He likes a minnow. Could you get him out of the house for an hour? M.', thanks: 'Bliss. I sat down. He was back by four. M.' },
];
/** When those run out. {fish} {kg} {when} */
export const ASK_MORE: readonly string[] = [
  'Another {fish}, if you are passing, {when}. One over {kg} would settle an argument. M.', 'Only a small thing. A {fish} over {kg}, {when}. I will explain when I see you. M.', 'I have started a list. Next on it is a {fish} over {kg}, {when}. M.', 'Would you look in on the {fish}, {when}? The big one, over {kg}. He has not been himself. M.',
];
export const THANKS_MORE: readonly string[] = ['That was the very one. M.', 'Ticked off. I do like ticking things off. M.', 'Settled. I was right. M.', 'Much better, thank you. So is he. M.'];
/** For whoever takes her up on it. */
export const APPLES = 'There is a basket hung on the lowest branch, with a cloth over it, and your name on the cloth. Under it are eleven apples, a slice of something, and a note: I was only out at the shops. Do not wait. Take these. M.';
export const DOCK_FIRST = 'From Nell Pyke, boathouse: I buy fish. Also there is a boat drifted in here that nobody has asked for. There is a path, if you keep the water on your right.';
export const DOCK_AFTER = 'A light, out on the water, where there did not use to be one. It is there every night now. It is somebody’s window.';
