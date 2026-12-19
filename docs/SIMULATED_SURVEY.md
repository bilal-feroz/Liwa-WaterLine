# Simulated survey: 50 personas, not real people

> **Simulated.** Nobody real answered this survey. Fifty anonymous personas, written by an AI model, answered from a written copy of what the live site shows on 18 December 2026. It is a rehearsal to find likely problems before testing with a real farm. It is not evidence that anyone uses Liwa Waterline, and it is not counted as user testing. The two real people who tried the app are in [USER_TESTS.md](USER_TESTS.md).

## How it was run

1. **What they saw.** [simulated-survey/walkthrough.md](simulated-survey/walkthrough.md) is the text of the live screens: the weekly WhatsApp message, the operator's run page, the minutes page, the pump log and the 3D farm. The personas could judge only what it says.
2. **Who they were.** [simulated-survey/make_personas.py](simulated-survey/make_personas.py) builds the 50 people from a fixed seed: role, age, first language, what they can read, phone skill and one line about their situation. No names, only ids L01 to L50. The mix is our guess at who is around a Liwa pump, not a sample of anyone.
3. **What they were asked.** [simulated-survey/questions.md](simulated-survey/questions.md): a task that fits the role, five statements scored 1 to 5, whether they would use it on one block for a week, their main worry, one change and one sentence in their own words.
4. **Who answered.** Two AI agents, 25 personas each, told to stay inside each persona, to judge each one on its own and not to aim for any score. The answers are in [simulated-survey/answers.json](simulated-survey/answers.json) and the tables below come from [simulated-survey/tally.py](simulated-survey/tally.py).

## Results

| Who | People |
|---|---:|
| Liwa date-farm owner, Emirati, decides on watering | 10 |
| Pump operator on a Liwa farm, from Pakistan, speaks Urdu | 8 |
| Pump operator on a Liwa farm, not an Urdu or Arabic reader | 6 |
| Young family member who handles the farm's phone and WhatsApp | 6 |
| Farm manager or agronomist on a larger Liwa farm | 5 |
| Older Liwa farm owner, 60+, little phone use | 4 |
| Agriculture extension or municipality staff in Al Dhafra | 4 |
| University student in agriculture, environment or engineering | 4 |
| Caretaker or regular user of a falaj-fed oasis in Al Ain, not a Liwa pump farm | 3 |

### Did they finish the task?

| Who | Done | Partly | Failed |
|---|---:|---:|---:|
| Liwa date-farm owner, Emirati, decides on watering | 3 | 6 | 1 |
| Pump operator on a Liwa farm, from Pakistan, speaks Urdu | 6 | 2 | 0 |
| Pump operator on a Liwa farm, not an Urdu or Arabic reader | 0 | 2 | 4 |
| Young family member who handles the farm's phone and WhatsApp | 6 | 0 | 0 |
| Farm manager or agronomist on a larger Liwa farm | 5 | 0 | 0 |
| Older Liwa farm owner, 60+, little phone use | 0 | 2 | 2 |
| Agriculture extension or municipality staff in Al Dhafra | 3 | 1 | 0 |
| University student in agriculture, environment or engineering | 4 | 0 | 0 |
| Caretaker or regular user of a falaj-fed oasis in Al Ain, not a Liwa pump farm | 0 | 1 | 2 |
| **All 50** | 27 | 14 | 9 |

### Scores (1 = strongly disagree, 5 = strongly agree, mean)

| Who | I understood what to do | I trust the minutes it gives | The language worked for me | Less effort than now | I would tell another farm |
|---|---:|---:|---:|---:|---:|
| Liwa date-farm owner, Emirati, decides on watering | 3.6 | 2.8 | 3.7 | 3.0 | 3.1 |
| Pump operator on a Liwa farm, from Pakistan, speaks Urdu | 3.9 | 3.0 | 3.6 | 3.6 | 3.5 |
| Pump operator on a Liwa farm, not an Urdu or Arabic reader | 1.8 | 2.0 | 1.2 | 1.8 | 1.8 |
| Young family member who handles the farm's phone and WhatsApp | 4.7 | 3.0 | 3.8 | 4.2 | 4.0 |
| Farm manager or agronomist on a larger Liwa farm | 5.0 | 3.2 | 5.0 | 3.4 | 3.8 |
| Older Liwa farm owner, 60+, little phone use | 2.0 | 2.2 | 2.5 | 2.0 | 1.8 |
| Agriculture extension or municipality staff in Al Dhafra | 4.8 | 3.0 | 4.8 | 3.8 | 3.8 |
| University student in agriculture, environment or engineering | 5.0 | 4.0 | 5.0 | 4.2 | 4.8 |
| Caretaker or regular user of a falaj-fed oasis in Al Ain, not a Liwa pump farm | 1.7 | 2.3 | 2.0 | 1.7 | 1.3 |
| **All 50** | 3.7 | 2.8 | 3.5 | 3.1 | 3.2 |

### How the 50 answers spread

| Question | 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| I understood what to do | 4 | 8 | 7 | 13 | 18 |
| I trust the minutes it gives | 1 | 13 | 29 | 7 | 0 |
| The language worked for me | 6 | 4 | 10 | 18 | 12 |
| Less effort than now | 5 | 7 | 16 | 20 | 2 |
| I would tell another farm | 5 | 9 | 13 | 19 | 4 |

### Would use it on one block for a week?

| Who | Yes | Maybe | No |
|---|---:|---:|---:|
| Liwa date-farm owner, Emirati, decides on watering | 3 | 6 | 1 |
| Pump operator on a Liwa farm, from Pakistan, speaks Urdu | 7 | 1 | 0 |
| Pump operator on a Liwa farm, not an Urdu or Arabic reader | 0 | 2 | 4 |
| Young family member who handles the farm's phone and WhatsApp | 6 | 0 | 0 |
| Farm manager or agronomist on a larger Liwa farm | 2 | 3 | 0 |
| Older Liwa farm owner, 60+, little phone use | 0 | 2 | 2 |
| Agriculture extension or municipality staff in Al Dhafra | 2 | 2 | 0 |
| University student in agriculture, environment or engineering | 4 | 0 | 0 |
| Caretaker or regular user of a falaj-fed oasis in Al Ain, not a Liwa pump farm | 0 | 0 | 3 |
| **All 50** | 24 | 16 | 10 |

### Screens they used

| Screen | People |
|---|---:|
| message | 26 |
| minutes | 23 |
| log | 22 |
| run | 18 |
| 3d | 5 |

## What came up most

Counted by hand from each persona's task note, worry and request. One persona can count in more than one row.

| What came up | Personas | Mostly from |
|---|---:|---|
| The result does not reach the owner by itself. The run log stays on the operator's phone, and a reply of 1 or 2 is not proof the pump ran 40 minutes | 11 | owners, family helpers, managers |
| Wants evidence from a real farm before any cut. Example values and one study are not enough | 11 | managers, extension staff, students, owners |
| The Arabic and Urdu read like drafts, which they are | 10 | owners, family helpers, Urdu-speaking operators |
| Wants to hear it as a voice in their own language rather than read it | 10 | operators, older owners |
| Cannot read the screen at all: no Pashto, Bengali, Malayalam or Hindi, and the minutes page is in English only | 9 | operators who do not read Urdu or Arabic, oasis caretakers, an owner who reads only Arabic |
| ET0 is typed by hand; wants it pulled from a weather source | 5 | managers, extension staff, students |
| Too many steps on a phone; wants a person to set it up, or a call | 5 | older owners |
| Will it still beep if the phone sleeps or is in a pocket? | 4 | Urdu-speaking operators |
| Wants the salt check shown up front before any cut | 4 | owners, extension staff |
| Not made for falaj water, which comes by turns, not by a pump | 3 | oasis caretakers |

Some of what they said:

> “I am far away. A reply of 1 is not proof the pump ran 40 minutes.” (L32, owner)
>
> “There is no Bengali, so I only guess what the buttons mean.” (L09, operator other)
>
> “Clear. Start, wait, close, yes or no. Better than guessing time.” (L14, operator ur)
>
> “I need evidence from real farms, not example values, before I tell anyone to use it.” (L25, extension)
>
> “Less water is good only if the salt is washed out. Show me that first.” (L50, owner)
>
> “I do not read well on the phone. Tell the worker with your voice, like I do.” (L45, owner elder)

## Where the simulation got it wrong

- One operator (L05) worried that closing the page loses the count. It does not: the run page saves the countdown on the phone and carries on when the page is opened again. The walkthrough did not say so. What is true is that the alarm only sounds while the page is open.
- The personas could not tap, hear the alarm or stand at a valve in the heat. They read a description. A real operator may find steps easier or harder than they guessed.
- The scores are guesses by a model, not measurements. Read them as a ranking of likely problems, not as numbers to quote.

## What we take from it

1. **Send the result back to the owner.** Done: after the operator answers, the run page's “Tell the owner” button opens WhatsApp with the block, the day, the 1 or 2 reply, the minutes against the plan and whether every palm got water, in Arabic and then the operator's language. No server needed. It has not been tried by a real operator yet.
2. **Do not depend on reading.** Pictures on the run page buttons (open, close, every palm, some dry), and recorded voice clips so the page speaks even on a phone with no Urdu voice.
3. **Get the Arabic and Urdu checked.** Done once: on 19 December we read through both, in the weekly message and on the run page, and found them clear. A Liwa operator has not used them yet.
4. **Show the salt check in the message** when a cut is held, so the owner sees why.
5. **Later:** weather pulled in automatically, probe readings and many blocks at once. Useful for managers, but the pilot first needs one real block.
6. **Not for this pilot:** falaj oases. The method is for pumped wells.
