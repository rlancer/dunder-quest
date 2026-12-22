#!/usr/bin/env python3
"""Token's Eleven, episode 3: The Blueprint Room (lessons 7 and 8, embeddings and RAG). See series.py."""
from series import *

snippets = {
    "cosine": snip("cosine", "Do they point the same way?"),
    "topk": snip("top-k", "Score every plan, keep the best"),
    "chunk": snip("chunk", "Overlapping pieces"),
    "pipeline": snip("pipeline", "Retrieve, then answer"),
    "cited": snip("cited-answer", "An answer with its source"),
}
C1, C2, C3, C4 = "Embeddings: meaning as numbers", "Similarity search", "Chunking documents", "RAG: answers with sources"

beats = [
    # 1. Embeddings (lesson 7)
    beat("penny", "Previously. A table for three, right beside our own stolen bell.", chapter=C1,
         do=scene("street", [F("fold", 190, cues=[cue("beside", x=330)])], "Token's Eleven", "Episode 3: The Blueprint Room", "sting")),
    beat("max", "The bell leaves on the dessert trolley! We only need to know which door the trolley uses.",
         do=scene("van", [F("fold"), M("explain", cues=to(("dessert", "max_point"), ("only", "max_smooth"), ("door", "max_explain", "wag"))), P("type")], sfx="door")),
    beat("fingers", "The city keeps the building plans. There are ten thousand.", do=scene("van", [F("fold", cues=to(("There", "fingers_shrug"))), M("smooth"), P("look")], zoom=0)),
    beat("max", "Bring me all of them.", hold=.4, do=scene("van", [F("fold"), M("smooth", cues=to(("all", "max_triumph"))), P("look")], zoom=1)),
    beat("fingers", "They don't fit through the van window.", hold=.3, do=scene("van", [F("plans"), M("smooth"), P("look")], zoom=0, sfx="steps")),
    beat("penny", "It's called a context window. He can only read what fits. And I pay for every page.",
         do=scene("van", [F("plans"), M("baffled"), P("look", cues=to(("only", "penny_type"), ("pay", "penny_look")))], zoom=2, sfx="tape")),
    beat("graca", "Shh. I am Dona Graça. I keep the plans.", say="[whispering] Shh. I am Dona Grassa. I keep the plans.",
         do=scene("archive", [F("fold", 170), G("hush", cues=to(("Dona", "graca_offer")))], "The archive", "Ten thousand blueprints.", "whoosh", slam=1.1)),
    beat("fingers", "Great. Where's D, for dessert?", do=scene("archive", [F("explain", 170), G("offer")], zoom=0)),
    beat("graca", "We do not file by name here. We file by meaning. The dessert trolley is beside the cake lift. The pigeon loft is over there.",
         say="[whispering] We do not file by name here. We file by meaning. The dessert trolley is beside the cake lift. The pigeon loft is over there.",
         do=scene("archive", [F("fold", 170, cues=to(("meaning", "fingers_shrug"), ("dessert", "fingers_fold"))), G("offer", cues=to(("dessert", "graca_offer"), ("pigeon", "graca_point")))], zoom=1)),
    beat("fingers", "She turns each plan into a list of numbers. Plans that mean similar things get numbers that point the same way. That list is called an embedding.",
         do=diagram("archive", "Filed by meaning", "An embedding is a direction.", [["dessert trolley", "This way", "a list of numbers"], ["cake lift", "Same way", "similar meaning"], ["pigeon loft", "Elsewhere", "not related"]], "whoosh")),

    # 2. Similarity search (lesson 7)
    beat("graca", "To compare two plans, I ask only one thing. Do they point the same way?", chapter=C2,
         say="[whispering] To compare two plans, I ask only one thing. Do they point the same way?",
         do=scene("archive", [F("fold", 170), G("offer", cues=to(("point", "graca_point")))], "The same way?", "Cosine similarity.", "whoosh", slam=1.4)),
    beat("fingers", "Cosine similarity. The same direction scores one. Unrelated scores zero. Opposite scores minus one.",
         do=split("cosine", "fingers_explain", "Compare directions", "Only the direction counts, not the size.", [8], art="archive", cues=to(("Unrelated", "fingers_shrug"), ("Opposite", "fingers_fold")))
         + then("same", split("cosine", "fingers_explain", "Compare directions", "1 is the same way, 0 is unrelated.", [11], art="archive"))
         + then("Unrelated", split("cosine", "fingers_shrug", "Compare directions", "1 is the same way, 0 is unrelated.", [12], art="archive"))
         + then("Opposite", split("cosine", "fingers_fold", "Compare directions", "-1 is the opposite way.", [13], art="archive"))),
    beat("max", "I have always scored one.", do=scene("van", [M("smooth", 250), P("type", cues=to(("scored", "penny_look")))], zoom=0, sfx="radio")),
    beat("penny", "Against yourself.", hold=.6, do=scene("van", [M("smooth", 250, cues=to(("yourself", "max_baffled"))), P("look")], zoom=1)),
    beat("fingers", "So I turn my question into numbers too. Then I score every plan against it, sort them, and keep the best three.",
         do=split("topk", "fingers_fold", "Search by meaning", "Score, sort, slice.", [3], "whoosh", "archive", cues=to(("numbers", "fingers_explain")))
         + then("score", split("topk", "fingers_explain", "Search by meaning", "Score, sort, slice.", [5], art="archive"))
         + then("sort", split("topk", "fingers_explain", "Search by meaning", "Score, sort, slice.", [6, 7], art="archive", cues=to(("best", "fingers_fold"))))),
    beat("graca", "And the same model makes both lists. Two models are two different maps. You will get lost, and I will find your bones.",
         say="[whispering] And the same model makes both lists. Two models are two different maps. You will get lost, and I will find your bones.",
         do=scene("archive", [F("fold", 170, cues=to(("bones", "fingers_shrug"))), G("offer", cues=to(("different", "graca_point"), ("lost", "graca_offer")))], zoom=1)),
    beat("penny", "Ten thousand plans in. Three plans out. I like her.", hold=.3, do=scene("van", [M("smooth", 250), P("type", cues=to(("Three", "penny_look")))], zoom=1, sfx="tape")),

    # 3. Chunking (lesson 8)
    beat("fingers", "One plan is still enormous. So I cut each one into pieces, and file the pieces.", chapter=C3,
         do=scene("archive", [F("scissors", 170), G("offer")], "Cut it up", "Chunking.", "snip", slam=1.2)),
    beat("graca", "You CUT my PLANS?", say="[gasps] You... cut... my plans?!", hold=.2, do=scene("archive", [F("scissors", 170), G("point")], zoom=1, shake=True, sfx="stamp")),
    beat("fingers", "Copies! I cut copies.", hold=.3, do=scene("archive", [F("scissors", 170, cues=to(("cut", "fingers_shrug"))), G("hush")], zoom=0)),
    beat("max", "Aha! This piece says, the dessert trolley leaves by the.", say="Aha! This piece says: the dessert trolley leaves by the...", hold=.5,
         do=scene("van", [M("read", 250, cues=to(("by", "max_baffled"))), P("look")], zoom=0, sfx="radio")),
    beat("fingers", "I cut right through the middle of the fact. So now the pieces overlap. The end of one is the start of the next.",
         do=split("chunk", "fingers_scissors", "Let them overlap", "A fact on the edge stays whole somewhere.", [3, 4], "snip", "archive", cues=to(("So", "fingers_explain")))
         + then("end", split("chunk", "fingers_explain", "Let them overlap", "d ends one piece and starts the next.", [10, 11], art="archive"))),
    beat("penny", "We file the letter D twice. It is cheaper than being wrong once.", hold=.3, do=scene("van", [M("smooth", 250), P("type", cues=to(("cheaper", "penny_look")))], zoom=1, sfx="tape")),

    # 4. RAG (lesson 8)
    beat("max", "Who needs plans? The trolley leaves by the roof. In a balloon.", chapter=C4,
         do=scene("van", [F("fold"), M("smooth", cues=to(("roof", "max_explain"), ("balloon", "max_triumph"))), P("look")], "Which door?", "Ask him from memory.", "whoosh", slam=1.1)),
    beat("fingers", "He made that up. And he said it beautifully.", hold=.3, do=scene("van", [F("shrug", cues=to(("beautifully", "fingers_fold"))), M("smooth"), P("look")], zoom=0)),
    beat("fingers", "So first I find the best three pieces. I put them in the request, ahead of the question. And I give him one rule. Answer only from the documents. If it's not in there, say so.",
         do=split("pipeline", "fingers_explain", "Retrieve, then answer", "That's RAG: retrieval-augmented generation.", [2], "whoosh")
         + then("put", split("pipeline", "fingers_reading", "Retrieve, then answer", "The pieces go in ahead of the question.", [10, 11, 12, 16]))
         + then("rule", split("pipeline", "fingers_explain", "One rule", "Answer only from the documents.", [6], cues=to(("not", "fingers_fold"))))),
    beat("fingers", "Max. Which door does the trolley use?", do=scene("van", [F("reading"), M("read"), P("type")], zoom=0)),
    beat("max", "The kitchen door. It says so, right here.", do=scene("van", [F("reading"), M("read", cues=to(("says", "max_smooth"))), P("look")], zoom=1)),
    beat("fingers", "And with citations on, he shows you where. Here's one from our own returns policy. The exact words, which document, and where they start and end.",
         do=split("cited", "fingers_explain", "Show your source", "So a person can check it.", [3], "whoosh", cues=to(("exact", "fingers_fold")))
         + then("exact", split("cited", "fingers_fold", "Show your source", "So a person can check it.", [7]))
         + then("which", split("cited", "fingers_explain", "Show your source", "So a person can check it.", [8, 9, 10, 11]))),
    beat("fingers", "And what's the chef's favourite colour?", do=scene("van", [F("fold", cues=to(("favourite", "fingers_shrug"))), M("read"), P("type")], zoom=0)),
    beat("max", "The documents don't say.", say="The documents... don't say.", hold=.5, do=scene("van", [F("fold"), M("read", cues=to(("don't", "max_baffled"))), P("type", cues=to(("say", "penny_look")))], zoom=1)),
    beat("penny", "He didn't know something, and he said so. Write down the date.", hold=.4,
         do=scene("van", [F("fold"), M("baffled"), P("look", cues=to(("Write", "penny_type")))], zoom=2, sfx="tape", sfxAt="Write")),
    beat("fingers", "So. Turn the text into numbers. Find the closest pieces. Then answer from those, and show where it came from.",
         do=panels("archive", [{"who": "graca_offer", "name": "Embed", "note": "meaning as numbers", "cues": to(("Turn", "graca_point"))},
                               {"who": "fingers_plans", "name": "Retrieve", "note": "the closest pieces", "cues": to(("closest", "fingers_reading"))},
                               {"who": "max_read", "name": "Answer", "note": "with the source", "art": "van"}])),
    beat("graca", "The plans come back on Friday. Or I will come to your van. And I will whisper.", hold=.6,
         say="[whispering] The plans come back on Friday. Or I will come to your van. And I will whisper.",
         do=scene("archive", [F("plans", 170), G("offer", cues=to(("van", "graca_point"), ("whisper", "graca_offer")))], zoom=1)),
    beat("fingers", "Next time: the kitchen needs a waiter, and I have never carried a plate. The lessons are at dunderquest dot com slash learn slash A I.",
         do=outro([F("fold", 88, cues=to(("never", "fingers_shrug"), ("lessons", "fingers_explain"))), M("smooth", 448)], "The Playbook", "Agent Skills and prompt caching.")),
    beat("max", "The kitchen door! Marvellous. Where are we going?"),
]

write("ai-embeddings-rag", 3, beats, snippets,
      title="RAG and Embeddings Explained: Similarity Search, Chunking, Answers With Sources",
      summary="How an AI answers from your documents: embeddings turn text into numbers, cosine similarity finds the closest pieces, "
              "chunks overlap so no fact is cut in half, and RAG makes the model answer from what it found, with citations.",
      story="Max can only read what fits through the van window, Fingers is your code and does the searching, and Dona Graça files ten "
            "thousand blueprints by what they mean.",
      thumb=["RAG &", "EMBEDDINGS", "search by meaning"], thumb_cast=[["graca_point", 330], ["fingers_plans", 456]], thumb_art="archive",
      thumb_alt="Pixel art: Dona Graça, a tiny archivist with huge round glasses and blueprints in her hair, points with a ruler in a vast "
                "archive, beside Fingers, whose arms are full of rolled-up blueprints.",
      tags=["rag explained", "retrieval augmented generation", "embeddings explained", "vector search", "cosine similarity", "chunking",
            "llm citations", "vector database", "semantic search", "claude api", "ai engineering", "Dunder Quest"],
      hashtags="#AI #RAG #Embeddings", level="intermediate", music_db=-14)  # quieter: Dona Graça whispers
