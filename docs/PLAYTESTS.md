# Playtests

Scripted players and screenshots unless noted. No person has tested on a real phone yet.

## Round 1: does the catch work?
| Found | Changed |
|---|---|
| Holding forever landed a medium fish; everyone landed everything | Line stays frayed, sudden tugs, fish that charge the dock |
| Mashing was as good as playing well | Reel takes a moment to spin up |
| Rod did not visibly bend in a fight | Rod is raised and always bows towards the fish |
| Could not see what was on the line | A painted shadow under the line, vague far out, unmistakable near |
| Cross-hatching on the water at phone resolution | Stroke positions stored exactly |

## Round 2: does it stay calm?
| Found | Changed |
|---|---|
| Sound was a wall of noise: quiet and loud moments differed by 2 dB | Noise bed cut by 13 dB; laps, drips and insects now stand clear of it |
| A heavy chord sat under big fights, against the brief | Cut to a quarter; low knocks raised to where phone speakers can play them |
| A big fish bit every fourth cast, so none was a jolt | About one in nine casts |
| A tapping player scared off every fish forever | Only the first early tap of a cast counts |
| A messy fight could last 98 seconds | Tired fish give up sooner; reel keeps its spin. Under 65 in the worst case |
| A last run could start with too little warning | Always the full half second |

## Round 3: is it beautiful, and clear?
| Found | Changed |
|---|---|
| Landed fish first appeared over the dock | Rises from where the line meets the water, with the line attached |
| Hint text crossed the rod | Hints moved into the sky, near where the eye already is |
| Stroke ends looked like digital glitches | Rounded, brushed ends |
| Moon was smeared flat | Keeps its shape, with a brushed rim |
| Giant's shadow reached up over the far trees | Length limited by the water available |

## Round 4: fresh eyes
A separate reviewer played the build knowing only the brief. Verdict: relaxing, yes; raises your pulse, not yet.

| Found | Changed |
|---|---|
| **Serious.** Fights could be won by tapping blindly, or by slowly watching the needle and ignoring the fish | Reeling as a big pull lands now frays the line badly; giving line at that moment tires the fish. Needle-only play lands the giant 1% of the time |
| **Serious.** The leaping fish flew tail first, over a second copy of itself, with the line tied to the splash | Rebuilt: one fish, nose first both ways, cut cleanly at the waterline, line in its mouth |
| Cream words unreadable on the golden sky | Dark lettering whenever the sky is pale |
| First big fish snapped the line in under two seconds, and did not say why | It rests before its first run, line frays half as fast in the first two big fights, and a loss says what to do |
| No medium fight by day; small fish all alike | Heavy bream fight for about 5 seconds and must be given line; small fights scale with weight; common fish seldom repeat; twice the descriptions, shuffled |
| No way to take a cast back without knowing the trick | A swipe reels it in, offered after a missed bite |
| "Tap!" pulled the eye off the bobber for five bites; bobber tiny far out | Two bites only; bobber a third larger at range |
| Rod, hint and card overlapped after a catch; title under the mute button in landscape; a clue contradicted the game; gauge touched the lantern | Fixed |
| Our own capture showed the hint saying "Reel" during a pull | Never during a pull or its warning |

Our simulated players were part of the problem: none of them could notice a warning, so none showed that warnings did not matter. Each now has a chance of noticing, and one watches only the needle.

## Round 5: second fresh reviewer
Nothing serious found. They praised the leap, the loss lines and the reveals.

| Found | Changed |
|---|---|
| Short visits only ever saw golden hour, and four of the five fish | The evening starts later and is remembered between visits |
| All fish shared one shadow | Each has its own outline under water; the giant stays vague |
| Following the prompts beat every giant without risk | Warnings shorten as a big fish nears the dock, and it tugs more. **Only partly solved:** attentive players still land it nearly every time |
| New players could beat big fish with a blind rhythm | First-fight help reduced |
| The giant came too often to be an event | About one or two in ten minutes, down from two or three |
| A missed bite did not say why; "Too late" lingered; released fish crossed its own name | Fixed |

## Numbers after round 5
- Castable in 2.1 s on good 4G and 4.4 s on poor 4G with a slowed processor (measured in round 3; the build has grown by 4 KB since).
- Drawing speed on a real phone is unmeasured.
- Ten minutes, 200 simulated visits: about 28 casts, first big fish after about 50 seconds. Players who only ever cast short met no large fish in 38% of visits.
- The giant is landed by 1% watching only the needle, 11% tapping blindly, 27% clumsy, 70% first-timers, 98% regulars. Median fight 35 s. First two big fights are easier than this.

## Owner's verdict on Milestone 1: approved, with two fixes
| They said | What it was | Changed |
|---|---|---|
| The fish looks jerky while reeling; smoother shaking would be better | A real bug. The swimming stroke was worked out as total time multiplied by effort, so any change in effort threw the body to a random point in its stroke, worse the longer the visit | The fish is drawn by a body with weight (`src/render/swim.ts`): the stroke only moves forward, turns follow an arc, and head-shaking is a slow, wide swing. Largest jump per frame fell from 68 radians to 0.17. A test now guards it |
| The sky should move, subtly | Clouds moved, but too slowly to notice | Clouds drift and change shape, stars breathe, a few distant birds cross now and then. All of it nearly stops when the lake goes quiet |
| Keep the sound | | Generated sound stays |

# Milestone 2

Findings here avoid answers. Details that would spoil are in `spoilers/`.

## Round 1: looking at every place, weather, panel and big fish
| Found | Changed |
|---|---|
| Reeds, trees and ruins ended in a ruled line at the water | The lake is painted over their feet |
| A first meeting could be with an oddly coloured fish | Never on a first catch |
| One fish's mouth was cut off by the screen; a floating bottle sat under the words | Fixed |
| Clumsy players landed the rarest fish 1 time in 7, for ever | Each loss makes the next try gentler |
| Some first evenings opened in rain under a full moon | Always a clear dusk now, with a test |

## Round 2: three blind testers, three lakes, text version of the game
Testers were separate agents who saw no answers, code or notes.

- All three solved clues unaided, each with different answers. One completed the book in 246 casts, roughly two to three weeks of short visits.
- Every one of them was proudest of finding a hidden place on the map. "Best in the game."
- Early rare fish felt too easy, later ones earned. That is the intended slope.

| Found | Changed |
|---|---|
| The quiet came on nearly every cast and nobody knew what it meant | Only for fish not met yet; explained in a line the first few times |
| Nothing said a paper had been answered | The catch now says so |
| "There is not much left in the tin", "all but one corner", "the middle of it" sent people wrong | Rewritten |
| By the middle they were "parsing slots, not reading people" | Twice the openings, five new ways to rule things out |
| Nothing marked the thirtieth fish | One line. The real ending is Milestone 3 |

## Round 3: a fourth blind tester, rewritten papers
Solved nine targets in 208 casts on a fourth lake. Proud of the map puzzles; understood the quiet this time and relied on it.

| Found | Changed |
|---|---|
| Clues that rule things out "felt like filling in a form" | At most one of that kind for each sort of condition in a lake. The evocative ones, which testers quote back, now do most of the work |
| "Measure the same from here" gave no direction | Says to follow the lane until you are that far away |
| Papers used plain words for places that have names | They use the names |
| A paper could arrive for something just solved | It changes to another |
| The same rare fish came twelve times and lost its mystery | Repeat visits are about half as likely |

## Round 4: fresh reviewer, real touch, knew only the brief
| Found | Changed |
|---|---|
| **Serious.** Waiting in the right place for the right sky showed nothing. You had to row away and back | It happens in front of you. Tested on 25 lakes |
| Rare fish could bite on a new player's very first cast | None in the first ten casts, unless a paper has mentioned it, and no lake hides one under its opening sky |
| "Let go!" came after the pull had begun | Comes with the warning, for the first four big fights |
| Simply holding on beat playing well against ordinary mid-sized fish | Holding now loses most of them (0 to 48% landed); a clumsy player who eases off still lands 93% or more |
| The map moved under the finger | Fixed height |
| Sitting felt like a settings form | "Put the rod down" comes first. Waiting for a particular sky is offered underneath |
| Close button and tabs scrolled over the fish; bait button did not say Bait; coffee hidden by a button; keyboard could cover the naming box; night was labelled before it looked like night; "Open water" and "Stillwater" for the same place; no lead on where a boat comes from | Fixed |
| Sideways phones got a sliver of lake | The game waits and asks to be turned upright |

## Round 5: second fresh reviewer, on the fixed build
Verdict: nothing stops play. Proud of solving a hidden place from two papers and two pencil lines.

| Found | Changed |
|---|---|
| **Serious.** The button that saves a new place's name ignored the first tap | One tap saves it. The browser test now does this with an odd name at two sizes |
| The boat card promised the whole map, then the deep water refused | It says what is still out of reach, and why |
| Early papers asked for a bait not yet found | No paper mentions a bait before you have it. The first two never need it |
| The title stayed up over travel and sitting | It fades after six seconds for someone returning, or when anything opens |
| "Put the rod down", but the rod stayed up | It is laid aside |
| Book's Close button out of thumb reach; map labels printed over each other | Moved; spread out |
| "A right answer can feel wrong" | Checked: the odds measured were for repeat catches. A first meeting comes by the fifth bite at most, now tested |

Left alone: open water is still called Stillwater, because it counts as Stillwater. Pages for unmet fish stay sparse until Milestone 3 gives them more to say.

## Numbers
- Lakes checked after the last change to the generator: about 1,400, all solvable, on top of some 4,600 before the final wording pass.
- castable in 2.8 s on good 4G and 4.7 s on poor 4G with a slowed processor.
- Simulated players finish the book in 159 to 303 casts. Anyone ignoring the papers never does.
- Sound: 15 scenes measured, no clipping, ambience -24 to -28 LUFS, storm -21.
- Drawing speed on a real phone is still unmeasured.

# Milestone 3

## Round 1: the owner, and a cold reader
| Found | Changed |
|---|---|
| **Owner:** places on the edge of the map could not be visited | Tapping them did nothing. All seven named places can now be rowed to, looked at and visited |
| A separate agent read every page in three random orders and could say what happened each time | Kept |
| It was unsure how the ending is reached: one reading of two was equally fair | Every page that touches it was rewritten to say one thing |
| Two pairs of pages contradicted each other; two facts were told four times | Rewritten, one page replaced |
| Three pages gave the whole story away if found early | People hold back what they know until you have some pages |
| Every scrap ended on the same dry remark | The writers now sound different |

## Round 2: two blind testers, two lakes, text version
Both reached the ending unaided, at casts 163 and 172, and could say what had happened.

| Found | Changed |
|---|---|
| Both worked out the ending early and met silence. One decided it was broken | Being right early is always answered, with what is missing |
| Most of what you show people got the same brush-off | About fifty new replies |
| Coins meant nothing after about cast 125 | Three comforts to save for |
| Nothing much to return for afterwards | New notes that only come after the ending |

## Round 3: two more blind testers, two more lakes, one who "just wants to fish"
Both reached the ending, at casts 168 and 227. Four out of four. All called it moving, and named the changes around the lake afterwards as the best reward.

| Found | Changed |
|---|---|
| Right place, hour and weather, but not enough story yet: still silence | Answered |
| Right spot on the map at the wrong time only "felt like somewhere", so one tester doubted correct sums | Says plainly that the place is right and the time is not |
| One hint had two false answers | Reworded so only one fits |
| After the ending, people went back to their old stories | Eighteen new lines. Nobody pretends any more |
| All four would go back out, but only for a few visits once the book is full | Still the weakest point. See the backlog |

## Round 4: my own look at every screen, small phone
| Found | Changed |
|---|---|
| Edie, an old woman, had been painted with a beard | Repainted |
| Map names sat on top of the rings; the cast hint was unreadable over buildings | Moved |
| Closing the game during the ending lost the rest of it for good | It plays again in full, once |
| Loading had slipped to 5.5 s on a slow phone | 4.5 s, faster than Milestone 2. The brush strokes were being painted twelve deep |
| One new sound was too loud, and too low for a phone speaker | Turned down, raised in pitch |

## Round 5: a returning tester, after the ending
The tester from round 3 played on for 108 casts. With the new requests they would "keep coming back a few minutes a day for one or two weeks". Before, it was a few visits.

| Found | Changed |
|---|---|
| Two requests were completed by accident, before being read | One only counts after it has been read, and other notes never push it off |
| Fish in a trap were lost when the basket was full | They stay in the trap |
| An invitation led nowhere | It leads somewhere |

## Round 6: fresh reviewer, real touch, knew only the brief
| Found | Changed |
|---|---|
| **Serious.** A double tap in the shop bought the next thing on the shelf as well | One thing at a time, marked "Yours", with what to do with it. Now part of the browser run |
| People, doors and buildings looked tappable and were not | They are |
| The heron's post on the map led to empty water | It is a real place |
| A person's whole talk could be used up in one sitting | Three new things a visit, then they have to get on |
| A long fish name pushed the words under the buttons | Smaller name, and the card moves up |
| The first kept fish pointed to a place with no map yet | The map arrives with it |
| Walking crossed open water | Follows the shore |
| Only "sell all", with no idea what was worth what | Lists what each sort fetches. Holding one back was left out: there is nothing else to do with a fish |
| Same sentence twice when a fish was missed; notes only closed by their button; map's Close out of thumb reach; things you cannot afford too faint | Fixed |

## Round 7: second fresh reviewer (the parts the first had no time for), and a second cold reader
Reviewer: "None confirmed" under serious. Bottles, codes, coming home after hours, the shop, the long fight and every weather held up.

| Found | Changed |
|---|---|
| Taking up a trap that still held fish lost them | Not offered until it is empty |
| Close covered messages on small phones | Messages scroll clear of it |
| "Flick up to cast" stayed across open panels | Hidden while anything is open |
| The picture carries no link | Waiting for a public address (Milestone 4) |

Reader: 95% sure what happened, and 85 to 90% sure of where, how and when the ending happens (55 to 90% before the rewrite). No real contradictions. Small line edits made.

## Numbers
- Four blind players on four different lakes, one of whom came back afterwards: all four reached the ending unaided, in 163 to 227 casts.
- Simulated players could reach the ending by about cast 163 (quick) or 200 (slow). Anyone ignoring the clues never does.
- Castable in 2.3 s on good 4G and 4.0 s on poor 4G with a slowed processor (Milestone 2: 2.8 and 4.7).
- About 2,600 more lakes checked, all solvable. Existing lakes keep their answers.
- Sound: nothing clips; the ending sits at -20 LUFS, ordinary evenings at -25.

# Milestone 4

## Round 1: on the host's own software, at a pretend address
| Found | Changed |
|---|---|
| Offline, the game would not open (the host redirects its first page) | Stored in a form the browser accepts |
| Two tabs: the older wrote over the newer lake | The older takes up the newer |
| An icon on the home screen may open to an empty lake | It offers "Bring my lake here", and the code page warns first |
| On an empty lake the code page began with a useless code | Only the way in is shown |

## Round 2: updates and speed
- A phone holding an older build offline gets the newer one on its next visit, keeps its lake, and works offline again (`tools/play/update.mjs`).
- Clearing out the old build's files took longer than 4 s twice, while the machine was busy; about 3 s in seven later runs. Late clearing leaves a few unused files and nothing worse.
- Castable in 2.3 s on good 4G and 4.1 s on poor 4G with a slow phone, as before.

## Round 3: fresh reviewer, as an invited friend
Nothing serious. First fish in 14 to 17 s without help; something new in each of the next 18 casts; the shared picture gives nothing away; totals matched exactly.

| Found | Changed |
|---|---|
| Asking for feedback at two weeks makes everyone count as "came back" | The guide says to keep a picture of the totals first |
| A lake moved by code counted as a second, new person | The first day travels with the code; an empty home-screen icon is not counted |
| Changes made by hand to the feedback message were lost | A changed message is left alone, with a button to write it again |
| A phone that will not save said nothing | The game says so once, and points to the code |
| The "Keep it safe" card had no way to act | It has the code and a copy button, and says why |
| The first note gave the wrong way round to the boathouse | Corrected |
| Two tabs both open: the older lost a catch | It takes up the newer lake at once |
| Totals showed "0%" before anyone could have come back | Says "too early to say" |

One check failed once on a busy machine: three quick taps in the shop bought two things. The likely cause is that the machine's taps were too slow to count as quick, but the failed run did not record them, so this is not proven. The shop now ignores hurried taps for as long as they keep coming, and the check measures its own taps. It has passed four times since.

## Round 4: at the real address
Two phone sizes, real touch, no test tools: castable in 2.4 s, two fish each, reopened offline with nothing lost, picture sent with the link, feedback message written, no errors. The live files are the same as the build here. Spoiler notes and source are not served.

## Round 5: at the GitHub Pages address
Two phone sizes, real touch, no test tools: castable in 1.7 to 1.9 s, fish caught, reopened offline with nothing lost, picture sent with the new link, feedback written, nothing sent anywhere else, no errors. The live files are the same as the build here. The spoiler files are not served there, though anyone can read them in the public repository.
- A script waited 30 s without a bite. Fish were biting: the "Tap!" prompt it looked for is only shown for the first two. In 1,200 simulated casts the longest wait was 11 s.

### One failure not explained
"The lake did not arrive on the other phone" came up once while eight test browsers were running. It has not come back in 12 moves of simple lakes, 33 of the same finished lake, or three later full runs, each about a second. No cause was found. The check now prints what differed. The lake being replaced is kept on the phone (`strange-waters:before`), and the code still works on the first phone, so nothing is lost if it does happen.

### Pass if
The targets need real people and two weeks, so none is judged yet.
