---
title: A Game About Nothing: learn HTTP and REST at the counters of New York
date: 2026-11-26
kind: news
summary: Our ninth game teaches HTTP and REST APIs. Every counter in the city is a web server, and every errand is a request.
game: nothing
---

Stu Lerner is a stand-up comedian who notices things, and what he's noticed is that the whole internet is people asking for things. *A Game About Nothing* is our ninth game, a spoof of the 1990s New York sitcom, and it teaches HTTP and REST. Every counter in the city is a little web server, and every scene is an errand.

You make a request slip from cards: a method, a path, headers, a body. You never type. You send it over the counter and read what comes back: the status line, the headers that matter and the body.

In the third episode Lenny Kaplan has booked two tables at the Jade Lantern, to be safe, and wants the spare one gone before they charge him for it. Quietly. Two cards do it:

```
DELETE /tables/4 HTTP/1.1
Host: jade.example

HTTP/1.1 204 No Content
```

`204` means it worked and there's nothing to send back. A response about nothing, as Stu points out.

Five episodes and twenty scenes go from a `GET` for the menu to a `PATCH` with a token, a version and a body, by way of JSON, ETags, `If-Match`, `401` and `403`. Stu teaches each new idea in a stand-up set and every line is voiced.

The counters are real HTTP. Every request the cards can make, about 450 of them, is also sent to a real server with real `fetch`, and the game has to agree with it on the status, headers, body and the data left behind. The one house rule is labelled on screen: only `POST`, `PUT` and `PATCH` carry a body, because `fetch` won't send a `GET` with one.

[Play it in your browser](/nothing/play/), see [the five episodes](/nothing/), or watch [the trailer](https://www.youtube.com/watch?v=Vv5iIuROf7Q).
