# The console manual

A step-by-step guide to the Terra Chartarum editorial console, for people who do not
write code. The technical description is in
[editorial-console.md](editorial-console.md).

The console is a private website at <https://admin.terra-chartarum.org>. It shows
every essay, map, room and research programme, published or not. The editor uses it to
publish and organise them. Contributors use it to suggest changes.

## Find what you need

| I want to…                               | Who can  | Go to                                                        |
| ---------------------------------------- | -------- | ------------------------------------------------------------ |
| Sign in for the first time               | Everyone | [Set up](#1-set-up-once)                                     |
| Suggest a correction                     | Everyone | [Propose a change](#3-propose-a-change)                      |
| Suggest a new essay                      | Everyone | [Propose a new essay](#4-propose-a-new-essay)                |
| Answer a proposal                        | Editor   | [Decide on a proposal](#5-decide-on-a-proposal)              |
| Add an essay idea yourself               | Editor   | [Add an essay idea](#add-an-essay-idea-without-a-proposal)   |
| Start writing a planned essay            | Editor   | [Start an essay](#start-a-planned-essay)                     |
| Change the words of an essay             | Editor   | [Change an essay's text](#6-write-and-change-an-essays-text) |
| Publish, postpone or take down           | Editor   | [Publish and take down](#7-publish-postpone-and-take-down)   |
| Record progress or set a deadline        | Editor   | [Stages and deadlines](#8-stages-and-deadlines)              |
| Move something to another room           | Editor   | [Rooms and links](#9-rooms-and-links)                        |
| Change the order of essays in a room     | Editor   | [Reading order](#10-reading-order-in-a-room)                 |
| Start, park or finish a programme        | Editor   | [Change a programme](#11-change-a-programme)                 |
| Add a new programme                      | Editor   | [Add a programme](#12-add-a-new-programme)                   |
| See what is coming up or what needs work | Everyone | [Look things up](#13-look-things-up)                         |
| Understand a message or fix a problem    | Everyone | [When something goes wrong](#14-when-something-goes-wrong)   |

**Two things the console does not do.** It cannot edit the text of an essay, which you do
on GitHub ([section 6](#6-write-and-change-an-essays-text)). It cannot add a map: ask
whoever maintains the site's files.

## Words you will meet

| Word          | Meaning                                                                                                  |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| **Record**    | One essay, map, room or programme.                                                                       |
| **Room**      | One of the site's seven themes: Earth, Map, City, Border, Road, Archive, Theatre.                        |
| **Programme** | A longer research project that can hold several essays.                                                  |
| **Proposal**  | A written suggestion. It changes nothing until someone acts on it.                                       |
| **GitHub**    | The service that stores the site's files and their full history.                                         |
| **Token**     | A long password that lets the console act on GitHub for you.                                             |
| **Commit**    | A saved change, with a date, an author and a short description.                                          |
| **main**      | The official version of the site's files. "Commit to main" means "save this for real".                   |
| **Build**     | The automatic step that turns the files into the website. It runs after each change and once each night. |
| **Checks**    | Automatic tests that run after each change.                                                              |

Every essay and map also has a **state**:

| State         | What visitors see                                                           |
| ------------- | --------------------------------------------------------------------------- |
| **Live**      | The page is public.                                                         |
| **Scheduled** | Nothing yet. It becomes public on its date.                                 |
| **Held**      | Nothing. It has no date. (Files show this as the date `2099-01-01`.)        |
| **Withdrawn** | A notice that it was taken down, with the reason.                           |
| **Planned**   | Nothing. The essay is an idea and is not written yet. Maps never have this. |

## 1. Set up, once

You need two things: permission to open the console, and a token so that it can act for
you. You can look around without a token, but not propose or change anything.

### Sign in

1. The editor adds your email address to the console's guest list.
2. Open <https://admin.terra-chartarum.org> and follow the sign-in page.

### Make your token

You need a GitHub account. **Settings** in the console has these steps too, with links
to the right GitHub pages.

**If you are a contributor:**

1. Accept the GitHub invitation to `terra-chartarum-proposals`. It arrives by email.
2. In the console, open **Settings** and follow the link to GitHub's classic token
   page.
3. Tick **repo**, and set the expiration to 90 days or less.
4. Create the token and copy it. GitHub shows it only once. It starts with `ghp_`.

**If you are the editor:**

1. In the console, open **Settings** and follow the link to GitHub's fine-grained token
   page.
2. Set the expiration to 90 days.
3. Under **Only select repositories**, choose `terra-chartarum` and
   `terra-chartarum-proposals`.
4. Give it **Contents: read and write** and **Issues: read and write**.
5. Create the token and copy it. It starts with `github_pat_`.

**Then, for both:** paste the token into **Token**, enter its last day in **Expires
on**, and press **Save token**.

![Settings after saving a token: it says when the token expires and that you are the editor](images/console-manual/settings-token.png)

The page then says either "you are the editor, with every control" or "you are a
contributor. You see everything and can file proposals."

> **Keep your token private.** Anyone who has it can act as you. Never put it in an
> email, a chat or a proposal. On a shared computer, press **Remove token from this
> browser** when you finish.

The token is saved in one browser on one device. On another device, repeat these steps.
When it expires, make a new one and save it in the same place.

## 2. Find your way around

![The dashboard, with the menu at the top](images/console-manual/dashboard.png)

The menu is at the top of every page. **More** opens the less-used pages.

- **Numbers and cards can be clicked.** On the dashboard, pressing the number above
  "Held" opens the list of held essays.
- **Lists have filter buttons** above them, such as "Live" or "Stage: draft".
- **"As of the build of…"** under the title says how fresh the page is. After a change,
  the page can take several minutes to catch up. Reload it.

An essay's page has six tabs:

![An essay's page with its six tabs](images/console-manual/essay-tabs.png)

| Tab               | What is there                                     |
| ----------------- | ------------------------------------------------- |
| **Content**       | State, word count, sections, and links to read it |
| **References**    | The works it and its maps cite                    |
| **Relationships** | Its rooms, programme and linked records           |
| **Publication**   | All the editor's controls                         |
| **History**       | Every past change                                 |
| **Proposals**     | Open suggestions, and the form to add one         |

To read an essay that is not public yet, use the **Private preview** link under
**Content**. It has its own guest list, so ask the editor if it refuses you.

## 3. Propose a change

Use this for a correction, a better wording, a missing source, or anything you think
should change. It cannot break anything: it sends the editor a note. Proposals are
private.

**Example: a date is wrong in the essay "Cities Remember".**

1. Open **Essays** and choose **Cities Remember**.
2. Open the **Proposals** tab and press **Propose a change**.
3. Fill in the form:

   | Field                     | What to write                                                        |
   | ------------------------- | -------------------------------------------------------------------- |
   | **Section**               | The part it is in. Choose "Whole essay" if it is about all of it.    |
   | **The words it is about** | Copy the exact sentence from the essay.                              |
   | **Proposed change**       | The sentence as it should read.                                      |
   | **Reason**                | Why, for example "This is the date of the survey, not of the print." |
   | **Source (optional)**     | A book and page, or a web address.                                   |

4. Press **File proposal**.

![The proposal form, filled in](images/console-manual/propose-change.png)

You will see "Filed as issue 12." The number identifies your proposal, and it appears in
the list above the form. If something is missing, a red message says what.

**A good proposal is about one thing.** For three corrections, file three proposals. The
editor can then accept one and decline another.

The same form is in other places:

| To suggest a change to…              | Go to                                |
| ------------------------------------ | ------------------------------------ |
| A map's description, date or credits | **Maps** → the map → **Proposals**   |
| A room's introduction                | **Rooms** → the room → **Proposals** |
| The main menu, About or Colophon     | **More** → **Site texts**            |

On a map, a room or the menu, the first box is called **Field** instead of **Section**.
Programmes have no form, so write to the editor.

## 4. Propose a new essay

**Example: an essay about lighthouses on sea charts.**

1. Open **Essays** and scroll to **New essays**, at the bottom.
2. Press **Propose a new essay** and fill in the form:

   | Field                           | Example                                                                                                                 |
   | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
   | **Title**                       | The Lighthouse on the Chart                                                                                             |
   | **The question it asks**        | When a lighthouse first appears on a sea chart, is the chart describing the coast or advertising the power that lit it? |
   | **Room**                        | The Road                                                                                                                |
   | **Programme (optional)**        | none                                                                                                                    |
   | **Why it belongs on this site** | The Road follows maps made for travel, and no essay here yet asks what sea marks say about who controlled a coast.      |

3. Press **File proposal**.

![The new essay form, filled in](images/console-manual/propose-essay.png)

Write at least 80 characters, about one full sentence, for the question and for the
reason. The form accepts less, but the editor will have to complete it before accepting.

> The proposal is private. If it is accepted, the question and the reason become public.

## 5. Decide on a proposal

_Editor only._ All open proposals are on the **Dashboard**, under **Open proposals**. Each
is also on the page of the record it is about. Press one to open it.

![An open proposal with the editor's three buttons](images/console-manual/decide.png)

- **Mark reviewed** says you have read it. It stays open.
- **Decline** closes it. You can give a reason, which the proposer can read.
- **Accept** closes it as agreed.

### Accept a change

1. Create a ticket for the work in Jira. The console cannot create it.
2. Type its number, such as `KAN-600`, in **KAN ticket**.
3. Press **Accept**.

> **Accepting does not make the change.** It records that you agree. Someone still has to
> edit the text ([section 6](#6-write-and-change-an-essays-text)).

### Accept a new essay

No ticket is needed.

1. Press **Accept as a concept**.
2. Check the title, room, question and reason, and correct them if needed. **Address** is
   the last part of the web address, in lowercase with hyphens.
3. Press **Review the concept**, read the summary, then press **Commit to main**.

![The review of a new essay concept](images/console-manual/accept-essay.png)

The essay joins the list as **Planned**, at stage `concept`, and the proposal closes.
Visitors see nothing new on the site.

### Add an essay idea without a proposal

If the idea is your own, you do not need to propose it first.

1. Open **Essays** and scroll to **Add an essay without a proposal**.
2. Press **Add an essay** and fill in the same fields as above. The address fills itself in
   from the title.
3. Press **Review the concept**, then **Commit to main**.

It joins the list as **Planned**. Its page in the console appears when the console has
rebuilt, some minutes later.

## How every change works: review, then commit

_Editor only._ Everything the editor saves in the console ends the same way. **The first button never changes
anything.** It opens a **Review** under the controls:

![A review: a title, the line removed in red, the line added in green, and two buttons](images/console-manual/review.png)

- The bold line describes the change.
- Red lines starting with `-` are removed. Green lines starting with `+` are added.
- **Commit to main** saves it for real. **Cancel** forgets it.

After you commit, a card reports on the automatic checks. This takes some minutes:

![A saved change whose checks have all passed](images/console-manual/committed.png)

| It says                   | What to do                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Waiting** / **Running** | Nothing. You may close the page.                                                                          |
| **Passed**                | Nothing. All is well.                                                                                     |
| **Stopped**               | Usually nothing: a newer change replaced this one. Look at the newer one.                                 |
| **Failed**                | Ask for help and send the link shown. If the site's own build failed, visitors still see the old version. |

If a change would break the site, the console refuses it and says why:

![A refused change, with the reasons in red](images/console-manual/refused.png)

Nothing was saved. Solve the reasons listed, or press **Cancel**.

**There is no undo button.** To reverse a change, make the opposite one. For example, set
the old date again. **History** shows what it was before.

## 6. Write and change an essay's text

_Editor only._

### Start a planned essay

A planned essay is only an idea: it has no page. This creates the page, ready to write in.

**Example: start "The River Road".**

1. Open the essay and its **Publication** tab. Find **Start writing**.
2. Fill in the form:

   | Field                                      | What to write                                                |
   | ------------------------------------------ | ------------------------------------------------------------ |
   | **Subtitle**                               | Filled in already if the idea had one                        |
   | **Summary, one or two sentences**          | The text on the essay's card and in shared links             |
   | **Primary room**                           | Its home. Filled in already if the idea had one              |
   | **First year** and **Last year it covers** | Whole numbers, such as 1500 and 1900. For 200 BC, write -200 |

3. Press **Start the essay**, read the review, and press **Commit to main**.

![The form that starts an essay](images/console-manual/start-essay.png)

The review is long, because it shows two whole new files. That is normal.

The essay is now **Held**, so visitors do not see it. It has a placeholder cover and the
text "Write the essay here." Replace that text as described below. Some things have only
placeholder values and need help from whoever maintains the site's files before the essay
is published: the cover, the scores called "metaScores", and the lists of periods, regions
and themes.

### Change the text

The console does not edit the words of an essay. You edit them on GitHub, in your browser.
Contributors should [propose the change](#3-propose-a-change) instead.

**Example: correct a sentence in "Cities Remember".**

1. In the console, open the essay. On the **Content** tab, next to **Files**, press the
   file name `cities-remember.mdx`. It opens on GitHub.
2. Press the pencil button, **Edit this file**, at the top right of the text.
3. Find the sentence and correct it.
4. Press **Commit changes…** and describe the change in a few words, such as "Correct the
   survey date in Cities Remember".
5. Choose **Create a new branch for this commit and start a pull request**, then continue
   and create the pull request. A pull request is a change waiting for approval, so the
   checks run before anything is public.
6. Wait for the checks. When they are green, press the merge button. The site updates some
   minutes later.

**To stay out of trouble:**

- Change only ordinary sentences. Leave alone the block between the two `---` lines at the
  top, and anything inside `< >` or `{ }`.
- Use a hyphen (-), never a long dash (the em dash). The checks refuse it.
- Do not add or remove line breaks if you can avoid it.
- For release dates and rooms, use the console. It checks for mistakes first.

**Two older essays are different.** The text of _The Cartographic Sacrifice_ and _Speculum
Chartarum_ is in a web page file:
[cartography](https://github.com/vladsimion/terra-chartarum/blob/main/public/embed/cartography/index.html)
and
[speculum](https://github.com/vladsimion/terra-chartarum/blob/main/public/embed/speculum/index.html).
Ask for help with these unless you know HTML.

## 7. Publish, postpone and take down

_Editor only._ For an essay, open its **Publication** tab. For a map, scroll to **Change**.
The controls are under **Release**.

A planned essay has no release or room controls until you
[start it](#start-a-planned-essay).

### Give it a date

**Example: publish "Palimpsest Landscapes" on 1 February 2027.**

1. Open the essay's **Publication** tab.
2. Under **Release date**, choose 1 February 2027.
3. Press **Set release date**, read the review, and press **Commit to main**.

![The release controls](images/console-manual/release.png)

It becomes public with that night's build, which starts at 03:17 UTC. To publish now,
choose today's date. To postpone, choose a later one.

Two things to check first:

- **Is it ready?** The console lets you schedule an unfinished essay. If its stage is
  below `publish`, it is listed under **Attention**, but it still goes public on its date.
- **Which day is it?** Dates follow UTC, so "today" can differ from your calendar around
  midnight.

### Take it down: hold or withdraw?

|                  | **Hold**                                  | **Withdraw**                            |
| ---------------- | ----------------------------------------- | --------------------------------------- |
| Visitors see     | "Page not found"                          | A notice with your reason               |
| Use it for       | Something few people have seen, not ready | Something people may have read or cited |
| Available for    | Live or scheduled records                 | Live records only                       |
| To bring it back | Set a release date                        | Press **Restore** and give a date       |

**Example: withdraw an essay while image rights are checked.**

1. On the **Publication** tab, type "Image rights are being checked." in **Reason for
   withdrawing (public)**. Everyone can read it, so keep it polite and free of names.
2. If boxes are listed under "maps only it uses", tick the maps to take down with it.
3. Press **Withdraw**, read the review, and press **Commit to main**.

**Hold** is refused when other pages link to the essay, because those links would break.
The message names the pages. Withdraw it instead, or change those links first.

A map that a live essay uses is also refused. Take the essay down first, or both together.

## 8. Stages and deadlines

_Editor only._ Both are on the essay's **Publication** tab.

A **stage** says how far the work has come. A **state** says what visitors see. Moving a
stage never publishes or hides an essay.

| Stage       | What it needs before you can move it there                                        |
| ----------- | --------------------------------------------------------------------------------- |
| `concept`   | A question and a reason, each of at least 80 characters                           |
| `corpus`    | At least 8 maps with their sources, rights and scan quality; exactly one main map |
| `research`  | At least 4 works in the bibliography and 4 recorded claims                        |
| `outline`   | At least 3 sections, each with a map, and one interactive moment                  |
| `draft`     | A written draft, normally at least 3,000 words                                    |
| `build`     | The essay as a page, and an approved editorial review                             |
| `design-qa` | A cover and a social media image                                                  |
| `publish`   | At least 3 links to other pages of the site                                       |

Each stage also needs everything above it. Some older essays are exempt from this list.
These requirements are kept in the essay's files and are not filled in from the console.

**Move a stage:** choose it under **Stage**, press **Move stage**, review and commit. If the
essay has a deadline, a box offers to clear it at the same time.

**Set a deadline:**

1. Under **Deadline**, choose a day in **Due on**.
2. Say what is due, for example "List of eight maps". This is public.
3. Press **Set deadline**, review and commit.

It then shows in the **Calendar**. If the day passes and the stage has not moved, it is
marked overdue. An essay has one deadline at a time. **Clear deadline** removes it.

## 9. Rooms and links

_Editor only._ On an essay's **Publication** tab, or a map's page, find **Rooms and links**.

1. **Primary room** is its home.
2. **Also in** lists up to two more rooms.
3. **Headline of its primary room** makes it the room's featured essay or map. The old
   headline is replaced in the same change.
4. For a map you can also choose **Its essay**, **Related essays** and **Bibliography**.
5. Press **Review rooms and links**, review and commit.

**Example: show an essay in a second room.** Under **Also in**, tick **The Archive**. Press
**Review rooms and links**, then **Commit to main**.

A room cannot be both the primary room and an "also in" room.

## 10. Reading order in a room

_Editor only._

1. Open **Rooms** and choose the room.
2. Under **Reading order**, move essays with **Up** and **Down**.
3. Press **Review order**, review and commit.

![The reading order of a room, with Up and Down buttons](images/console-manual/reading-order.png)

Only essays whose primary room it is are listed. Held essays are included, so that they
are in the right place when they go live.

## 11. Change a programme

_Editor only._

| State        | Meaning              | Also needs                         |
| ------------ | -------------------- | ---------------------------------- |
| `concept`    | An idea              | Nothing                            |
| `registered` | Agreed, not started  | A dossier and a Jira epic          |
| `active`     | Work is under way    | A dossier and a Jira epic          |
| `parked`     | Paused               | Those two, and a restart condition |
| `completed`  | Finished             | A dossier and a Jira epic          |
| `retired`    | Given up or replaced | Nothing                            |

The **dossier** is the programme's page in Confluence, where its research notes are. The
**Jira epic** is the number of its group of tickets, such as `KAN-541`.

**Example: pause a programme until a specialist is found.**

1. Open **Programmes** and choose the programme.
2. Under **State**, choose `parked`.
3. In **Restart condition**, say what has to happen first: "A reader for the Slavonic
   sources is found."
4. Press **Review programme**, review and commit.

![The programme controls](images/console-manual/programme.png)

Parked programmes are listed under **Attention** with their restart conditions. To resume
one, choose `active`. The restart condition is then removed.

## 12. Add a new programme

_Editor only._

**Example: a programme called "Lights on the Coast".**

1. Open **Programmes** and scroll to **New programmes**, at the bottom.
2. Press **Add a programme** and fill in the form:

   | Field                         | What to write                                                                                          |
   | ----------------------------- | ------------------------------------------------------------------------------------------------------ |
   | **Title**                     | Lights on the Coast                                                                                    |
   | **Code**                      | A short name in lowercase with hyphens. It fills itself in from the title. It cannot be changed later. |
   | **State**                     | `concept` for an idea. The others need more: see [section 11](#11-change-a-programme).                 |
   | **Dossier** and **Jira epic** | Leave empty for a concept                                                                              |
   | **Note**                      | Optional, for example "A study of lighthouses on sea charts."                                          |

3. Press **Review the new programme**, then **Commit to main**.

![The new programme form](images/console-manual/add-programme.png)

Everything you write here is public. The programme appears in the list when the console has
rebuilt, some minutes later.

**When the programme is agreed**, create its Confluence page and Jira epic. Then open the
programme in the console, paste both, choose `registered`, and commit.

### Put an essay in a programme

1. Open the essay and its **Publication** tab.
2. Under **Programme**, choose one in **Belongs to**. Choose "none" to take it out.
3. Press **Review its programme**, then **Commit to main**.

An essay belongs to one programme at most, and needs none.

## 13. Look things up

These pages need no token and change nothing.

| Page                     | Use it to answer                                                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**            | How are we doing? What comes out in the next eight weeks? Did the last build work?                                        |
| **Attention**            | What needs work? Overdue essays, essays with no date, maps with open questions or no rights statement, parked programmes. |
| **Calendar**             | What comes out, or is due, each month? Held records have no date, so they are not shown.                                  |
| **More → Integrity**     | Which automatic checks passed? Where are there gaps?                                                                      |
| **More → Graph**         | How are the records connected? Lists can be downloaded as CSV, which opens in Excel.                                      |
| **More → Cartographers** | Which maps did this person make?                                                                                          |
| **More → Layers**        | Which layers does the Atlas have, and what are they linked to?                                                            |
| **More → Bibliography**  | Which maps and essays use this book?                                                                                      |

The number beside **Attention** is a to-do list, not an alarm. Much of it can wait.

**Example: find the maps with no rights statement.** Open **Maps** and press the filter **No
rights statement**.

## 14. When something goes wrong

| You see                                                          | What it means and what to do                                                                                       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| "…needs a GitHub token. Add it in Settings."                     | This browser has no token. See [Set up](#1-set-up-once).                                                           |
| "GitHub refused the token: it is wrong, revoked or expired."     | Make a new token and save it in **Settings**.                                                                      |
| "GitHub refused: the token lacks the permission for this…"       | The token was made without a needed tick box. Make a new one. If it worked earlier today, wait an hour first.      |
| "The token cannot see …terra-chartarum-proposals."               | Contributor: accept the GitHub invitation. Editor: include that repository in the token.                           |
| "That is not a GitHub token"                                     | Part of it was not copied. Copy it again, or make a new one.                                                       |
| "The editor needs a fine-grained token"                          | You made the contributor's kind. Follow the editor's steps.                                                        |
| "Read-only: only the editor changes records."                    | Normal for a contributor. Propose the change instead.                                                              |
| "GitHub did not answer within 20 seconds."                       | GitHub is slow. Reload the page. If you were saving, check on GitHub first, because the change may have been made. |
| "…is on main already; nothing was changed."                      | Something with that address or code exists. Reload the page, and choose another name if needed.                    |
| "Nothing changes."                                               | What you chose is what it already is.                                                                              |
| "main moved on while you were reviewing; nothing was committed." | Someone else saved a change at the same moment. Yours was not saved. Review it again.                              |
| "Records have changed since this console was built."             | The controls are up to date, but the rest of the page is a few minutes old. You can carry on.                      |
| "Wait for the console to rebuild, then reload this page."        | Wait some minutes and reload.                                                                                      |
| "The last build failed"                                          | Visitors still see the previous version. Follow the link and ask for help.                                         |
| My change is not on the site                                     | Look at the checks on the change. If they are running, wait. If the date is in the future, that is why.            |

**When you ask for help**, send the address of the page, what you pressed and the exact
message. A screenshot is ideal, but never one that shows your token.

## Who can see what

| What you write                                                 | Who can read it                                          |
| -------------------------------------------------------------- | -------------------------------------------------------- |
| Proposals, and the reason for declining one                    | The editor and all contributors                          |
| The reason for withdrawing                                     | Everyone: it is printed on the page                      |
| Deadlines, restart conditions, programme notes, accepted ideas | Everyone, in the site's public files on GitHub           |
| Your token                                                     | Nobody. It stays in your browser and goes only to GitHub |

The site's files are public even for an essay that is held. "Held" keeps it off the
website, not off GitHub.
