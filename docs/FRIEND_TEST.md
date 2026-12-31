# The friend test

Two weeks, 10 to 20 people, each on their own lake. The owner invites; nobody else does.

## The invitation (copy, change, send)
> I'm trying out a small fishing game and would love your honest take. It's calm, a little odd, and works in short visits. It needs a phone, held upright, with the sound on if you can.
>
> https://kraktbott.github.io/strangewaters/
>
> Open it in Safari or Chrome, and keep using the same one, because your lake is saved there. Please don't look for help or tell each other what you find: every lake is different. In about two weeks I'll ask how it went.

## After two weeks
**First, open the totals page and keep a picture of it.** The message below makes everyone open the game once more, which would count them all as coming back.

Then copy and send:
> Thank you for fishing. Could you open the game, tap Book, and at the bottom tap "Say how it went"? It makes a short message you can read first and then send me.

Paste the replies into the chat with Claude, without names.

## What is measured, and how
| Target | Where it comes from |
|---|---|
| Half still playing on day 7 | The totals page: "Came back a week or more later" |
| A quarter send a picture unasked | The message: "Pictures sent" |
| Half find a hidden place | The message: "hidden places" |
| Nobody stuck | The message: "no idea what to try next" |
| Nobody loses progress | The message: "ever forget" |
| Smooth on real phones | The message: "frames a second" |

## The totals page
https://strangewaters.example.workers.dev/counts Totals only. Anyone who has that address can read it. It holds a date, a word (`new`, `visit`, `day`, `fish`, `week`, `fortnight`) and a number. No network address, phone, browser or cookie is stored, and phones that ask not to be tracked are not counted.

## What it cannot tell
- The code behind the game is public, story included. Do not mention it to testers.
- Someone who clears their browser counts as new. So does someone on a second phone, until they bring their lake across.
- The totals include the owner's own visits, and one visit added by hand on 31 December 2026 to prove the counter works.
- People who never answer the message are only seen in the totals.
