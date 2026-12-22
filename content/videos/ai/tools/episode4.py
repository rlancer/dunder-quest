#!/usr/bin/env python3
"""Token's Eleven, episode 4: The Playbook (lessons 9 and 10, Agent Skills and prompt caching). See series.py."""
from series import *

snippets = {
    "folder": snip("skill-folder", "A skill is a folder"),
    "skill": snip("skill-md", "SKILL.md"),
    "names": snip("skill-name-rules", "The name rules"),
    "cache": snip("cache-control", "Mark where the stable part ends", (7, 16)),
    "usage": snip("cache-usage", "Did it work?"),
    "break": snip("silent-invalidators", "One changing byte"),
}
C1, C2, C3, C4 = "What an Agent Skill is", "When a skill loads", "Prompt caching", "What breaks the cache"

beats = [
    # 1. What an Agent Skill is (lesson 9)
    beat("penny", "Previously. The bell leaves by the kitchen door. So one of us must become a waiter.", chapter=C1,
         do=scene("street", [F("fold", 190, cues=[cue("kitchen", x=330)])], "Token's Eleven", "Episode 4: The Playbook", "sting")),
    beat("max", "I nominate the one who can leave the van.", hold=.5, do=scene("van", [F("fold", cues=to(("leave", "fingers_shrug"))), M("smooth", cues=to(("one", "max_point"))), P("look")], sfx="door")),
    beat("duarte", "So. The new waiter. Tonight you fold napkins, you pour wine, and you set fire to the pudding.",
         do=scene("kitchen", [F("waiter", 170), D("book", cues=to(("fold", "duarte_refuse"), ("pour", "duarte_book"), ("fire", "duarte_bow")))], "Undercover", "First night on the job.", "whoosh", slam=1.1)),
    beat("fingers", "Set fire to the what?", hold=.4, do=scene("kitchen", [F("waiter", 170), D("book")], zoom=0)),
    beat("max", "Do not panic, Fingers. I have a folder for that.", do=scene("van", [M("smooth", 250, cues=to(("folder", "max_read"))), P("look")], zoom=0, sfx="radio")),
    beat("fingers", "That's an Agent Skill. It's know-how in a folder. Only one file is required: SKILL.md. The rest is optional. Scripts to run, references to read, templates to copy.",
         say="That's an Agent Skill. It's know-how, in a folder. Only one file is required: skill dot M D. The rest is optional. Scripts to run, references to read, templates to copy.",
         do=split("folder", "fingers_folder", "Know-how in a folder", "Instructions, and whatever they need.", [2], "whoosh", "kitchen")
         + then("required", split("folder", "fingers_folder", "Only one is required", "SKILL.md holds the instructions.", [3], art="kitchen"))
         + then("Scripts", split("folder", "fingers_folder", "The rest is optional", "Scripts, references, templates.", [4, 5, 6, 7, 8, 9], art="kitchen"))),
    beat("max", "I have folders for napkins, for wine, for puddings, and for looking mysterious near a curtain.",
         do=scene("van", [M("read", 250, cues=to(("puddings", "max_explain"), ("mysterious", "max_smooth"))), P("type")], zoom=0)),

    # 2. When a skill loads (lesson 9)
    beat("penny", "Forty folders. I am not paying him to read forty folders.", chapter=C2, hold=.2,
         do=scene("van", [F("fold"), M("read"), P("look", cues=to(("not", "penny_stamp"), ("read", "penny_look")))], "Forty folders", "Who reads all this?", "tape", slam=1.0)),
    beat("fingers", "He doesn't read them. To start with, he sees only the labels. A name, and a description. When a job matches, he opens that one folder. And the extra files stay shut until a step needs them.",
         do=split("skill", "fingers_folder", "Labels first", "About 100 tokens for each skill.", [2, 3], "whoosh", "kitchen")
         + then("matches", split("skill", "fingers_folder", "Then the instructions", "Only when the job matches.", [6, 8, 9, 10], art="kitchen"))
         + then("extra", split("skill", "fingers_folder", "Then the extras", "Only when a step needs them.", [8, 9], art="kitchen"))),
    beat("duarte", "Table four. The pudding. Now.", do=scene("kitchen", [F("waiter", 170), D("refuse")], zoom=1)),
    beat("fingers", "Max! It's on fire! Which folder?", do=scene("kitchen", [F("flambe", 190), D("book", 350)], shake=True, sfx="flames")),
    beat("max", "Let me see. There is one here labelled, stuff.", hold=.6, do=scene("van", [M("read", 250, cues=to(("stuff", "max_baffled"))), P("look")], zoom=0, sfx="radio")),
    beat("fingers", "Stuff is not a description! Say what it does, and when to use it. In the words people really use. Like, help, my pudding is on fire.",
         do=scene("kitchen", [F("flambe", 190), D("book", 350)], zoom=0)
         + then("Say", split("skill", "fingers_flambe", "A label that works", "What it does, and when to use it.", [3], art="kitchen"))),
    beat("max", "Ah! Here. Hold the pan away from your face. Now put the lid on.", do=scene("van", [M("read", 250, cues=to(("face", "max_explain"), ("lid", "max_read"))), P("look")], zoom=0)),
    beat("duarte", "Magnificent. Now do table five.", hold=.4, do=scene("kitchen", [F("waiter", 170), D("bow")], zoom=1, sfx="bell")),
    beat("penny", "Even the names have rules. Lowercase letters, digits and single hyphens. And the name must match the folder. I enforce this.",
         do=split("names", "penny_type", "Names have rules", "From the Agent Skills specification.", [3, 4, 5, 6], "tape", cues=to(("single", "penny_look")))
         + then("match", split("names", "penny_look", "Names have rules", "The name must match its folder.", [7], cues=to(("I", "penny_stamp"), ("this", "penny_type", "still"))))
         ),

    # 3. Prompt caching (lesson 10)
    beat("fingers", "Max, table six wants the wine list.", chapter=C3, do=scene("kitchen", [F("waiter", 170)], "The same briefing", "Again. And again.", "radio", slam=1.0)),
    beat("max", "Who is this? What is wine? Why am I holding a folder?", hold=.4, do=scene("van", [M("read", 250, cues=to(("What", "max_baffled"))), P("look")], zoom=0)),
    beat("fingers", "He forgets, so every single call starts with the whole briefing. Who he is, the tools, the plan, the labels. And then one new line at the end.",
         do=panels("van", [{"who": "max_smooth", "name": "The briefing", "note": "the same every call"}, {"who": "max_baffled", "name": "The question", "note": "one new line"}])),
    beat("penny", "Eighteen thousand tokens. The same ones. Every call. I hear them in my sleep.", hold=.3,
         do=scene("van", [M("baffled"), P("type", cues=to(("hear", "penny_look")))], zoom=1, sfx="tape")),
    beat("fingers", "So I put a marker where the part that never changes ends. The API saves everything up to there, and the next call picks up from it. It lasts five minutes, and every use starts the clock again.",
         do=split("cache", "fingers_folder", "Mark the stable part", "Everything up to here is saved.", [5], "whoosh", "kitchen")
         + then("lasts", split("cache", "fingers_folder", "Mark the stable part", "5 minutes by default, reset by each read.", [5], art="kitchen"))),
    beat("penny", "Eighteen thousand, two hundred and forty tokens, read from the cache. On most models, that's a tenth of the price. Saving them cost a little extra. Use them twice, and it's paid for.",
         do=split("usage", "penny_type", "Read from the cache", "0.1× the input price on most models.", [5], "tape", cues=to(("tenth", "penny_look")))
         + then("Saving", split("usage", "penny_look", "Writing costs extra", "1.25× once, for the 5-minute cache.", [4], cues=to(("twice", "penny_type"))))),
    beat("penny", "I feel something. I think it is joy.", hold=.7, do=scene("van", [F("fold"), M("smooth"), P("look")], zoom=2)),

    # 4. What breaks the cache (lesson 10)
    beat("penny", "Cache reads: zero. Who touched it?", chapter=C4, hold=.2,
         do=scene("van", [F("fold"), M("smooth"), P("type", cues=[cue("zero", "penny_stamp"), cue("Who", "penny_look")])], "Cache reads: 0", "Somebody changed something.", "stamp", slam=1.0)),
    beat("max", "I put the time at the top of my briefing. A gentleman always knows the time.", do=scene("van", [F("fold"), M("smooth", cues=to(("top", "max_explain"), ("gentleman", "max_smooth"))), P("look")], zoom=1)),
    beat("fingers", "The match has to be exact, starting from the first word. Change one thing at the top, and everything after it is new again. So keep the top frozen, and put whatever changes at the end.",
         do=split("break", "fingers_folder", "It never matches", "The time is different on every call.", [2], "whoosh")
         + then("keep", split("break", "fingers_folder", "Freeze the top", "Changing facts go after the marker.", [5, 6, 7, 8]))),
    beat("fingers", "Tools count too. They come first of all. Add one halfway through, or shuffle the list, and you're back to zero.",
         do=diagram("van", "The order matters", "A change breaks everything after it.", [["first", "Tools", "keep the list fixed"], ["then", "System", "keep it frozen"], ["last", "Messages", "what changes goes here"]])),
    beat("max", "And if I only change it a little?", do=scene("van", [F("fold"), M("smooth", cues=to(("little", "max_explain"))), P("type", cues=to(("little", "penny_look")))], zoom=1)),
    beat("penny", "Declined.", hold=.4, do=scene("van", [F("fold"), M("baffled"), P("stamp", cues=[cue(.25, "penny_type", type=False), cue(.7, "penny_look")])], zoom=2, shake=True, sfx="stamp", sfxAt=.25)),
    beat("fingers", "So. Put know-how in folders, with good labels. Keep the start of the prompt the same. And check the usage to see if it worked.",
         do=panels("kitchen", [{"who": "fingers_folder", "name": "Skills", "note": "loaded when needed"},
                               {"who": "max_read", "name": "Same start", "note": "so it's cached", "art": "van"},
                               {"who": "penny_look", "name": "Check usage", "note": "cache_read_input_tokens", "art": "van"}])),
    beat("duarte", "You have a gift. From today, you are head waiter.", do=scene("kitchen", [F("waiter", 170), D("bow", cues=to(("head", "duarte_book")))], zoom=1)),
    beat("fingers", "Max, we need to do this soon. They've given me a pension.", hold=.5, do=scene("kitchen", [F("waiter", 170), D("bow")], sfx="radio")),
    beat("fingers", "Next time: the big night, a rehearsal, and a very suspicious note. The lessons are at dunderquest dot com slash learn slash A I.",
         do=outro([F("waiter", 88), M("smooth", 448)], "The Inside Note", "Evals, prompt injection and approvals.")),
    beat("max", "Congratulations! You must be the new waiter."),
]

write("ai-skills-caching", 4, beats, snippets,
      title="Agent Skills and Prompt Caching Explained: SKILL.md, cache_control, Cheaper Calls",
      summary="Two ways to stop repeating yourself to an AI model: Agent Skills, folders of know-how it opens only when a job needs them, "
              "and prompt caching, which reuses the part of your prompt that never changes.",
      story="Max forgets the whole job between calls, Fingers is your code and goes undercover as a waiter with only a folder to help, and "
            "Penny pays for every token.",
      thumb=["AGENT SKILLS", "& CACHING", "SKILL.md · cache_control"], thumb_cast=[["fingers_flambe", 440]], thumb_art="kitchen",
      thumb_alt="Pixel art: Fingers, in a white waiter's jacket over a tangerine jumpsuit, holds a flaming pan at arm's length in a grand "
                "casino kitchen.",
      tags=["agent skills", "SKILL.md", "claude skills", "prompt caching", "cache_control", "llm cost", "reduce llm cost", "ai agents",
            "context engineering", "claude api", "ai engineering", "Dunder Quest"],
      hashtags="#AI #AgentSkills #LLM", level="advanced")
