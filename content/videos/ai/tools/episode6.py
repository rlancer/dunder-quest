#!/usr/bin/env python3
"""Token's Eleven, episode 6, a bonus: One More Job (lesson 13, skills vs MCP vs plugins). See series.py.

A skill is the folder, MCP is the telephone and a plugin is the suitcase they travel in. Duarte plays the server."""
from series import *

snippets = {
    "skill": snip("skill-uses-mcp", "SKILL.md"),
    "mcp": snip("plugin-mcp-json", "mcp.json"),
    "tree": snip("plugin-folder", "A plugin is a folder"),
}
C1, C2, C3, C4, C5 = "Skills vs MCP vs plugins", "A skill is know-how", "MCP is a connection", "A plugin packs them both", "Which one do you need?"

beats = [
    # 1. The short answer
    beat("fingers", "The bell is home. We're retired. No more napkins.", chapter=C1, do=scene("shop", [F("bell", 170)], "Token's Eleven", "Episode 6: One More Job", "sting", slam=1.8)),
    beat("duarte", "Good morning. My cousin in Porto also has a bicycle shop. And now, a casino has his bell.", do=scene("shop", [F("fold", 150), D("bow", 350, cues=to(("casino", "duarte_refuse")))], zoom=1, sfx="door")),
    beat("fingers", "How many casinos take bells?", do=scene("shop", [F("shrug", 150), D("book", 350)], zoom=0)),
    beat("duarte", "In my family? Two.", hold=.5, do=scene("shop", [F("fold", 150), D("book", 350)], zoom=1)),
    beat("max", "We shall send his crew everything! A skill! A server! A plugin! Which of those is which?",
         do=scene("van", [M("triumph", 250, cues=to(("Which", "max_baffled"))), P("type", cues=to(("Which", "penny_look")))], zoom=0, sfx="radio")),
    beat("fingers", "Easy. A skill is know-how. MCP is a connection. And a plugin is the suitcase you pack them in.",
         do=panels("van", [{"who": "max_read", "name": "Skill", "note": "know-how"}, {"who": "duarte_phone", "name": "MCP", "note": "a connection", "art": "dining_bare"},
                           {"who": "fingers_open", "name": "Plugin", "note": "the suitcase", "art": "shop"}])),

    # 2. Skills
    beat("fingers", "Start with the skill. It's a folder, and the instructions inside say how we do something. This one's for returns. Ask for the order number. Look it up. Under thirty days, with a receipt? Accept it.", chapter=C2,
         do=split("skill", "fingers_both", "A skill is know-how", "Instructions, in plain words.", [2, 3], "whoosh", "shop")
         + then("Ask", split("skill", "fingers_both", "A skill is know-how", "How our shop does it.", [8], art="shop"))
         + then("Look", split("skill", "fingers_both", "A skill is know-how", "How our shop does it.", [9], art="shop"))
         + then("Under", split("skill", "fingers_both", "A skill is know-how", "How our shop does it.", [10], art="shop"))),
    beat("max", "Marvellous. I have read it. I am now an expert in returns.", do=scene("van", [F("fold"), M("read", cues=to(("expert", "max_smooth"))), P("look")], zoom=1)),
    beat("penny", "Then what did order forty-one buy?", hold=.4, do=scene("van", [F("fold"), M("smooth"), P("look")], zoom=2)),
    beat("max", "A boat?", hold=.6, do=scene("van", [F("fold"), M("baffled"), P("look")], zoom=1)),
    beat("fingers", "And that's where a skill stops. He knows our rules by heart. But he can't see a single order.",
         do=scene("van", [F("explain", cues=to(("But", "fingers_shrug"))), M("read"), P("look")], zoom=0)),
    beat("penny", "At least it is cheap. About fifty tokens, until somebody opens it.", do=scene("van", [F("fold"), M("read"), P("type", cues=to(("until", "penny_look")))], zoom=2, sfx="tape")),

    # 3. MCP
    beat("fingers", "So we give him a phone line. That's MCP, the Model Context Protocol. This is the address. And at the other end is a server, with tools he can call.", chapter=C3,
         do=split("mcp", "fingers_both", "MCP is a connection", "A line to another system.", [4], "whoosh", "shop")
         + then("address", split("mcp", "fingers_both", "MCP is a connection", "The server's address.", [6], art="shop"))),
    beat("duarte", "Orders desk. Give me a number.", do=scene("dining_bare", [D("phone", 264)], "The server", "It has tools. It has no opinions.", "bell", slam=1.1)),
    beat("max", "Forty-one, my good man!", do=scene("van", [M("explain", 250), P("type")], zoom=0, sfx="radio")),
    beat("duarte", "One helmet. Bought six weeks ago.", do=scene("dining_bare", [D("lookup", 264)], zoom=0)),
    beat("max", "Splendid. Give them a refund!", do=scene("van", [M("smooth", 250, cues=to(("Give", "max_point"))), P("look")], zoom=0)),
    beat("duarte", "I look things up. I do not know your rules.", hold=.4, do=scene("dining_bare", [D("phone", 264)], zoom=0)),
    beat("fingers", "And that's where MCP stops. Now he can see the order. But the connection doesn't tell him what we'd do about it. That's in the skill. And six weeks is too long.",
         do=scene("van", [F("explain", cues=to(("But", "fingers_shrug"))), M("smooth"), P("look")], zoom=0)
         + then("That's#2", split("skill", "fingers_both", "The rule is in the skill", "Six weeks is more than 30 days.", [10], "whoosh", "shop"))),
    beat("fingers", "So they work together. The skill says when to call, and what to do with the answer. MCP makes the call.",
         do=split("skill", "fingers_both", "Better together", "The skill says when to call.", [9], art="shop")
         + then("answer", split("skill", "fingers_both", "Better together", "And what to do with the answer.", [10], art="shop"))
         + then("MCP", scene("shop", [F("both", 264)], zoom=0))),

    # 4. Plugins
    beat("fingers", "Now, Porto needs both. I could post them the folder. Then the phone number. Then a letter about where it all goes.", chapter=C4,
         do=scene("street", [F("both", 264)], "Next stop, Porto", "How do we send all this?", "whoosh", slam=1.2)),
    beat("penny", "That is three stamps.", hold=.4, do=scene("van", [M("smooth"), P("stamp", cues=[cue(.3, "penny_type", type=False), cue("three", "penny_look")])], zoom=1, sfx="stamp", sfxAt=.3)),
    beat("fingers", "Or one suitcase. That's a plugin. The skill goes in. The connection goes in. They install one thing, and it all turns up together.",
         do=split("tree", "fingers_open", "A plugin packs both", "One folder, one install.", [2], "whoosh", "shop")
         + then("skill", split("tree", "fingers_open", "A plugin packs both", "The know-how goes in.", [7, 8, 9], art="shop"))
         + then("connection", split("tree", "fingers_open", "A plugin packs both", "The connection goes in.", [5], art="shop"))
         + then("install", split("tree", "fingers_open", "A plugin packs both", "One folder, one install.", [2], art="shop"))),
    beat("max", "So the suitcase is the clever one!", do=scene("van", [M("explain", 250), P("look")], zoom=0)),
    beat("fingers", "No. The suitcase knows nothing. It's only as good as what you pack.", do=scene("shop", [F("suitcase", 264)], zoom=0)),
    beat("fingers", "It does need a label, though. There's an open format called Agent Plugins, and apps like Codex, Cursor and Copilot can read that one. Claude Code has its own. So put both labels on, and pack it once.",
         do=split("tree", "fingers_open", "Give it a label", "Agent Plugins: an open format.", [6], art="shop")
         + then("Claude", split("tree", "fingers_open", "Give it a label", "Claude Code's own label.", [3, 4], art="shop"))
         + then("both", split("tree", "fingers_open", "Give it two labels", "The same suitcase, packed once.", [4, 6], art="shop"))),
    beat("penny", "And look inside before you install one. A plugin can run programs on your computer. I opened Max's. It was all curtains.", hold=.5,
         do=scene("van", [M("smooth", cues=to(("curtains", "max_baffled"))), P("look")], zoom=1)),

    # 5. Choosing
    beat("fingers", "So, which one? If you keep explaining the same thing, write a skill. If he can't see something, or reach it, connect it with MCP. And if somebody else wants your setup, pack a plugin.", chapter=C5,
         do=diagram("shop", "Which one do you need?", "Start from what's going wrong.", [["doesn't know how", "Skill", "write it down"], ["can't reach it", "MCP", "connect it"], ["others want it", "Plugin", "pack it up"]])),
    beat("fingers", "And start with one. Nobody needs a suitcase to cross the room.", do=scene("shop", [F("suitcase", 180, cues=to(("Nobody", "fingers_shrug")))], zoom=0)),
    beat("duarte", "One suitcase. One install. My cousin has his bell.", hold=.4,
         do=scene("porto", [F("suitcase", 190), D("bell", 350, cues=to(("cousin", "duarte_bow")))], "Porto", "One install later.", "bell", slam=1.2)),
    beat("penny", "Postage. One stamp. I am almost happy.", hold=.4, do=scene("van", [M("smooth"), P("type", cues=to(("almost", "penny_look")))], zoom=1, sfx="tape")),
    beat("fingers", "The lesson is free, at dunderquest dot com slash learn slash A I. Now go and pack something useful.",
         do=outro([F("suitcase", 100), M("smooth", 448)], "The Second Bell", "Skills, MCP and plugins: read the lesson, take the quick checks.", "TOKEN'S ELEVEN / ONE MORE JOB")),
    beat("max", "What a lovely suitcase. Are we going somewhere?"),
]

write("ai-skills-mcp-plugins", 6, beats, snippets,
      title="Skills vs MCP vs Plugins: What's the Difference, and Which Do You Need?",
      summary="A skill is know-how, MCP is a connection, and a plugin is the package you ship them in. What each one does, where each one "
              "stops, how they work together, and how to pick.",
      story="Max knows everything and can reach nothing, Senhor Duarte answers the phone as the MCP server, and Fingers packs the suitcase.",
      thumb=["SKILLS vs MCP", "vs PLUGINS", "which one do you need?"], thumb_cast=[["fingers_open", 412, 1.5]], thumb_art="shop",
      thumb_alt="Pixel art: Fingers, in a tangerine jumpsuit in a sunny bicycle shop, holds open a leather suitcase with a folder and a "
                "telephone packed inside.",
      tags=["skills vs mcp", "mcp vs skills", "claude code plugins", "agent skills", "model context protocol", "mcp server", "SKILL.md",
            "agent plugins", "claude code", "codex plugins", "ai agents", "Dunder Quest"],
      hashtags="#AI #MCP #ClaudeCode", level="advanced")
