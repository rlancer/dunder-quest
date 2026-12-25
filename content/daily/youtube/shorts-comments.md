# Pinned comments for the daily review Shorts

One comment to post and pin on each "Does this AI's code work?" Short, #1 to #30. Each asks something people can answer or argue about, and none says which example is wrong.

To pin one, once its Short is public: post it from the Dunder Quest channel, open the menu beside the comment and choose **Pin**. YouTube's API can't pin comments. The web address is plain text on purpose, because links in Shorts comments can't be tapped, so set the Short's **related video** at the same time.

"If they reply" is for Rob, not for posting. Everything in it was run in Node, Python or SQLite on 25 December 2026, apart from which Python version added a feature.

## #1: `flatmates-or-vs-nullish` (JavaScript)

[Wednesday, December 23, 2026](https://www.youtube.com/shorts/qVaHIqWhT_k)

```text
Someone leaves their display name empty: "". Should your code keep the empty name, or swap in "Guest"? ?? keeps it, || swaps it. Which would you ship? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `??` also keeps `0` and `false`. It only steps in for `null` and `undefined`.

## #2: `dq-all-empty-list` (Python)

[Thursday, December 24, 2026](https://www.youtube.com/shorts/Ek3mlDIbFrI)

```text
If you'd designed Python, what would all([]) return: True, False or an error? Tell me why. There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `all([])` is `True` and `any([])` is `False`. `all()` looks for an item that fails, and an empty list has none.

## #3: `join-integer-division` (SQL)

[Friday, December 25, 2026](https://www.youtube.com/shorts/8YW35S5Y0kw)

```text
Run SELECT 1/2; in the database you use at work. Which database is it, and what did you get? They don't all agree. There's a new AI code review every day at dunderquest.com/daily
```

If they reply: SQLite gives `0`, and `1.0/2` gives `0.5`. The other databases were not run, so check before correcting anyone.

## #4: `flatmates-object-spread-order` (JavaScript)

[Saturday, December 26, 2026](https://www.youtube.com/shorts/gc0YGR-Vqzg)

```text
Where do you keep your default settings: in the function, in a config file or in the database? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: In the fixed version, a workspace with `size: undefined` still replaces the default, so you get `undefined`, not 20.

## #5: `dq-list-times-n` (Python)

[Sunday, December 27, 2026](https://www.youtube.com/shorts/6qKo4c96ns4)

```text
You need a 3 by 3 board of zeros in Python. What do you type? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `[[0] * 3] * 3` is one row, three times: change one square and all three rows change. `[[0] * 3 for _ in range(3)]` makes three separate rows.

## #6: `join-count-distinct-null` (SQL)

[Monday, December 28, 2026](https://www.youtube.com/shorts/SzYb0oS8Ia0)

```text
Does a guest checkout count as a customer? Your sales report has to pick one. What would you pick? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: To count all the guests as one more buyer: `COUNT(DISTINCT COALESCE(buyer, -1))`, as long as no real buyer is -1.

## #7: `flatmates-map-parseint-ids` (JavaScript)

[Tuesday, December 29, 2026](https://www.youtube.com/shorts/AhUdNDVOWXA)

```text
How do you turn text into a number in JavaScript: Number(), parseInt() or a plus sign? They don't always agree. There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `parseInt("42px", 10)` is `42` and `Number("42px")` is `NaN`. For empty text it flips: `parseInt("", 10)` is `NaN` and `Number("")` is `0`. The plus sign does what `Number()` does.

## #8: `dq-last-n-items` (Python)

[Wednesday, December 30, 2026](https://www.youtube.com/shorts/xopveIUMpUo)

```text
Someone asks your function for the last 0 items. Should they get an empty list or an error? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `ids[len(ids) - n:]` handles 0, but goes wrong when n is bigger than the list: the last 4 of `[1, 2, 3]` gives `[3]`.

## #9: `join-count-pending-jobs` (SQL)

[Thursday, December 31, 2026](https://www.youtube.com/shorts/fMFYIVi8auU)

```text
How does your team mark a job that hasn't finished: an empty finish time, or a status column? Which one has let you down? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `COUNT(*)` counts rows. `COUNT(finished)` skips the rows where `finished` is NULL.

## #10: `flatmates-set-keeps-order` (JavaScript)

[Friday, January 1, 2027](https://www.youtube.com/shorts/wJGh_gG9ayA)

```text
What do you type to remove repeats from a list in JavaScript: a Set, filter or a library? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: A Set compares objects by identity, so two separate `{id: 1}` objects both stay in.

## #11: `dq-round-up-division` (Python)

[Saturday, January 2, 2027](https://www.youtube.com/shorts/kRdS-25jfgo)

```text
What's the most annoying page limit you've had to work around? 100 records, 50, worse? Name the API. There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `-(-n // 100)` rounds up too. `math.ceil(n / 100)` is fine for everyday numbers but goes wrong on enormous ones, such as 10**17 + 1, because `/` gives a float.

## #12: `join-self-join-pairs` (SQL)

[Sunday, January 3, 2027](https://www.youtube.com/shorts/hx-3OF5rQIc)

```text
Ten people in a room all shake hands with each other once. How many handshakes? No looking it up. There's a new AI code review every day at dunderquest.com/daily
```

If they reply: 45. Counting each handshake from both sides gives 90.

## #13: `flatmates-emoji-string-length` (JavaScript)

[Monday, January 4, 2027](https://www.youtube.com/shorts/Hyt1TwZF4sw)

```text
How many characters is 👨‍👩‍👧? One, five or eight? Say how you counted. There's a new AI code review every day at dunderquest.com/daily
```

If they reply: All three are right. `.length` is 8 (16-bit units), spreading it gives 5 (code points), and `Intl.Segmenter` gives 1 (what a person sees).

## #14: `dq-dict-get-default` (Python)

[Tuesday, January 5, 2027](https://www.youtube.com/shorts/OslfkRW9gvE)

```text
Your code looks up a setting that isn't there. What should it get: a default, None or an error? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `d["b"]` raises `KeyError` and `d.get("b")` gives `None`. If the stored value is `None`, `d.get("b", -1)` gives `None`, not -1, because the key is there.

## #15: `join-sum-distinct` (SQL)

[Wednesday, January 6, 2027](https://www.youtube.com/shorts/IHowu07_RuY)

```text
Two refunds, same amount, same day. Real, or a duplicate? How would you tell? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: The amounts can't tell you, but a refund id can: `SELECT SUM(cents) FROM (SELECT DISTINCT id, cents FROM refunds)`.

## #16: `flatmates-sort-latency` (JavaScript)

[Thursday, January 7, 2027](https://www.youtube.com/shorts/6XR7lhalOKY)

```text
You can change one thing about JavaScript, and nothing breaks. What do you pick? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `sort()` compares as text; `sort((a, b) => a - b)` sorts numbers. The fix in the Short throws an error on an empty list, because `reduce` has nothing to start from.

## #17: `dq-lambda-in-loop` (Python)

[Friday, January 8, 2027](https://www.youtube.com/shorts/E_fatvnhbko)

```text
Lambda or a named function: when do you switch? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `functools.partial` also saves the value when the job is made.

## #18: `join-and-or-order` (SQL)

[Saturday, January 9, 2027](https://www.youtube.com/shorts/iv2rCpbSj6k)

```text
Urgent or overdue: which one gets looked at first on your team? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: Another way to write the fix: `team = 1 AND 1 IN (urgent, overdue)`.

## #19: `flatmates-spread-is-shallow` (JavaScript)

[Sunday, January 10, 2027](https://www.youtube.com/shorts/JHgk9J9Jzss)

```text
How do you copy an object in JavaScript: three dots, structuredClone, or to JSON and back? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `structuredClone` copies what's inside too, but throws an error if there's a function in there. JSON and back drops functions and turns dates into text.

## #20: `dq-lstrip-vs-removeprefix` (Python)

[Monday, January 11, 2027](https://www.youtube.com/shorts/6CQ5YV5I6po)

```text
What's the worst file name you've ever had to clean up? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `rstrip` does the same thing at the other end: `"text.txt".rstrip(".txt")` is `"te"`. `removeprefix` and `removesuffix` need Python 3.9 or newer.

## #21: `join-avg-coalesce` (SQL)

[Tuesday, January 12, 2027](https://www.youtube.com/shorts/STfD5_Z3ftU)

```text
A customer leaves the rating blank. Does that tell you nothing, or that they were unhappy? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: For a 5 and a blank, `AVG` skips the NULL and says 5. Turn the blank into 0 first and it says 2.5.

## #22: `flatmates-reduce-initial-value` (JavaScript)

[Wednesday, January 13, 2027](https://www.youtube.com/shorts/RQaa6k-HVoo)

```text
reduce or a plain loop: which would you rather find in someone else's code? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: Without the `0` at the end, an empty list throws a `TypeError`.

## #23: `dq-zip-stops-early` (Python)

[Thursday, January 14, 2027](https://www.youtube.com/shorts/MuMYYovZz7I)

```text
Two shopping lists: same things, different order. Are they the same list? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `[1, 2] == [2, 1]` is `False`; `sorted(a) == sorted(b)` ignores the order. `zip(a, b, strict=True)` raises an error if the lengths differ (Python 3.10 or newer).

## #24: `join-latest-row` (SQL)

[Friday, January 15, 2027](https://www.youtube.com/shorts/A6sxG0QPia0)

```text
What's the longest you've ever waited for a build to finish? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: If two builds finish at the same time, `LIMIT 1` picks one of them. Add the id to choose which: `ORDER BY done DESC, id DESC`.

## #25: `flatmates-boolean-false-string` (JavaScript)

[Saturday, January 16, 2027](https://www.youtube.com/shorts/38mD-x-6rSA)

```text
How do you switch a feature off: an environment variable, a config file or a feature flag service? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `Boolean("0")` is `true` as well. The only text that counts as false is empty text.

## #26: `dq-any-eats-iterator` (Python)

[Sunday, January 17, 2027](https://www.youtube.com/shorts/qlj5bS3gW_o)

```text
What can you only read once? A file, a stream, your boss's patience? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: With an ordinary list the AI's code is fine, because a list can be read again. It only goes wrong on something you can read once.

## #27: `join-range-edges` (SQL)

[Monday, January 18, 2027](https://www.youtube.com/shorts/X6abUgGz4ec)

```text
You book a room from 10 to 11. Can someone else book it from 11? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `BETWEEN 10 AND 20` includes 20. `BETWEEN 10 AND 19` works for whole numbers but misses 19.5.

## #28: `flatmates-indexof-zero` (JavaScript)

[Tuesday, January 19, 2027](https://www.youtube.com/shorts/I0v2P3j4MYA)

```text
Should lists start at 0 or 1? Pick a side. There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `tags.includes(tag)` says the same thing more plainly. They differ on `NaN`: `includes` finds it, `indexOf` doesn't.

## #29: `dq-split-with-space` (Python)

[Wednesday, January 20, 2027](https://www.youtube.com/shorts/RW-RVmlkWk4)

```text
Commas, tabs or spaces: what's the worst file you've ever had to split up? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: `"a  c".split(" ")` is `["a", "", "c"]`, and `"a  c".split()` is `["a", "c"]`.

## #30: `join-like-underscore` (SQL)

[Thursday, January 21, 2027](https://www.youtube.com/shorts/IcdgSz9ZtcE)

```text
What do you call your temporary files? tmp_, temp, asdf, final_final2? There's a new AI code review every day at dunderquest.com/daily
```

If they reply: In LIKE, `_` is exactly one character and `%` is any number, including none. SQLite's LIKE also ignores the case of A to Z.
