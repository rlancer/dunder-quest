# Launching on Hacker News and Reddit

**Never post, comment or submit anything without Rob.** He posts it himself, in his own words.

## Hacker News: `/daily/` is the Show HN

Read on 1 January 2027: [Show HN's rules](https://news.ycombinator.com/showhn.html) and [the guidelines](https://news.ycombinator.com/newsguidelines.html). Three of them decide this:

- **A Show HN has to be something people can try.** Blog posts, lists "and other reading material" are ruled out, and `/learn/` and `/videos/` are mostly lessons and videos. `/daily/` can be played in a minute with no sign-up, so that's the link: `https://dunderquest.com/daily/`.
- **"Please don't put generated text in HN posts"**, and the same goes for comments, AI-edited ones included. So there's nothing here to paste. Below are facts to write from.
- **Don't ask anyone for upvotes or comments**, anywhere, privately included.

**When:** Thursday 14 January 2027, about 8:30 AM Eastern, with three hours free to answer. That day's review (#26, Python) has a bug many experienced people will miss. The 30 reviews start again from the first on 19 January, so go before then, or write more first.

**The title** starts with "Show HN:" and says plainly what it is: a small piece of code every day, and can you tell whether it works. No adjectives, no site name, no counts.

**The first comment** is short, goes up straight after, and is written by hand. Facts it can use:

- What you do: see a few lines of code and what they should do, find the example it gets wrong (or say it's fine), choose the version that works, then predict one more result. Six of the 30 were right all along.
- Every version, right and wrong, is run in Bun, Python or SQLite by a test, and the page has to match what came back: `site/pages/daily.test.ts`.
- No sign-up. Answers stay in the browser.
- The code is MIT, and the art, music and voices aren't.
- AI models were used to make a lot of it. Say so first, before somebody finds it in the commit history.
- Why it was made, which is the part people there like best. That's Rob's to tell, or leave out.

Nothing personal about Rob has to go in it ([AGENTS.md](../../AGENTS.md)), but his username will be beside it, and the commits on GitHub have his name.

**Things people will ask.** Have a true answer ready:

| They'll ask | What's true |
| --- | --- |
| Did an AI really write that code? | The reviews are puzzles written for the page, each about a mistake that's easy to let through. They aren't logs of what a model said. |
| How do you know the answers are right? | The test above. For everything else, [the table](https://dunderquest.com/about/#checks) says what's run for each topic. |
| So everything is verified? | No. The MCP lessons' TypeScript is only checked for syntax, no AI model is called, and no script can check the explaining. |
| Isn't this AI slop? | Don't argue. Point at a check, and ask which part is wrong. |
| Why is it all pink? | It's a speed-dating night. Regex is looking for a match. |
| Is it open source? | The code is (MIT). The content isn't. |

If it gets no traction, don't delete it and post again: the guidelines rule that out.

**A second post, weeks later:** the story of the checks as an ordinary link, not a Show HN. It needs a blog post first, about what they caught: Playwright hiding the scrollbar a CSS lesson was about, Docker naming `0.0.0.0` on some runs and `:::8080` on others, Git printing in a different order through a pipe. Written by hand, for the same reason.

## Reddit

One subreddit at a time, a few days apart, each with a post written for it. Use an account with some history there, and answer every comment.

**Read the subreddit's rules on the day.** Reddit doesn't let our tools read them, so nothing in the "check" column has been confirmed.

| Where | Link | What to post about | Check first |
| --- | --- | --- | --- |
| r/SideProject | `/daily/` | The daily review, and that every answer is run | Little to check: it's for showing projects |
| r/webdev | `/learn/css/` | CSS traps measured in real Chrome: `100vw`, `min-width: 0`, sticky inside `overflow: hidden` | Whether projects are only for "Showoff Saturday" |
| r/learnprogramming | `/learn/python/` | Python from the first variable, free, with no sign-up | Its [wiki](https://www.reddit.com/r/learnprogramming/wiki/index) has a self-promotion policy, and wants resources to be reasonably complete |
| r/Python | `/daily/` | The Python reviews, and the test that runs them | Whether it still wants a Showcase post in three sections (What My Project Does, Target Audience, Comparison), and its rule on AI-made projects |

What works there is the thing itself in the post: paste the code and the three examples, ask which one it gets wrong, and put the link at the end. Say you made it, and that AI helped.

**Leave these out:**

- **r/opensource**: has barred projects that use AI since [24 October 2026](https://www.linux-magazine.com/Online/News/r-opensource-Bans-AI-Assisted-and-AI-Related-Projects?category=13443).
- **r/programming**: [banned AI content for a trial](https://tomshardware.com/tech-industry/artificial-intelligence/the-largest-programming-community-on-reddit-just-banned-all-content-related-to-ai-llms-r-programming-is-prioritizing-only-high-quality-discussions-about-ai) in April 2026, and we couldn't confirm what replaced it.

**The older posts** for Dunder Quest, Curb and Prince of Versions are in `site/pages/brand/kit.ts`. They were on the site at `/brand/launch/` until 1 January 2027, and were taken down so nobody finds a script for a post they've just read. Don't use them: they're generated, they're in the first person, and they sell the games.

## The day before

- [ ] `https://dunderquest.com/daily/` and `/about/#checks` are live and look right on a phone.
- [ ] The latest run on `main` is green.
- [ ] The GitHub repository's description, website and topics are about this site.
- [ ] Cloudflare: every view of `/daily/` runs the Worker once (the page is never cached), and the free plan stops at 100,000 a day. Check which plan the account is on. `/learn/` and the rest are static files, and don't count.
- [ ] Somebody is free for three hours, with [the feedback inbox](https://dunderquest.com/admin/feedback) open.

## Afterwards

Write here what was posted, where, the link, how many came (Cloudflare Web Analytics) and what they said was wrong. Fix those first.
