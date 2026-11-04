---
title: Save the Cat (Cat-Chat-Duel)
description: A real-time multiplayer typing game for 2 to 6 players. Type the same word faster than your rivals so your park worker cuts the branch before it lands on your cat.
date: 2026-10-02
areas: [apps]
tags: [Node.js, WebSockets, SQLite, JavaScript, Multiplayer, Game]
highlights:
  - value: 2 to 6
    label: players per match
  - value: ~3,000
    label: words across 10 levels
  - value: "0"
    label: npm dependencies
status: Playable
cover: /images/cat-chat-duel-cover.png
links:
  - label: Source code
    url: https://github.com/ard9/Cat-Chat-Duel
  - label: Demo video (45 s)
    url: https://github.com/ard9/Cat-Chat-Duel/blob/main/docs/demo.mp4
---

## How it plays

Everyone in the match gets the same word at the same time. Finish it before the timer runs
out and your park worker cuts the branch above your cat. The faster you are, the more points
you score. If you are too slow or make too many typos, your branch falls a little more, and
when it reaches 100% you are out. The cat is only startled, never hurt. The last cat
standing wins.

## What I built

- **Real-time multiplayer.** Quick Match pairs you with whoever is waiting, or you can
  create a private room and share its 4-letter code.
- **Fair on any connection.** The server measures each player's ping and credits back the
  network delay, so a slower connection does not lose a race it actually won.
- **Accounts, avatars and Elo ratings,** with a global leaderboard and match history, plus
  a solo mode whose scores are also checked on the server.
- **Robust to dropped connections.** A player who disconnects has 15 seconds to come back,
  and the match pauses and resumes where it left off.
- **Works on phones** with a built-in on-screen keyboard and compact rival cards.
- **Zero npm dependencies.** Plain JavaScript in the browser and Node.js on the server, with
  built-in SQLite and a hand-written WebSocket server.

![A rival is knocked out when their branch reaches 100%](/images/cat-chat-duel-knockout.png)

![Leaderboard with match ratings and solo best scores](/images/cat-chat-duel-leaderboard.png)

## Run it yourself

You need Node.js 22.13 or newer. Clone the repository and run `node server.js`, then open
the address it prints. The README explains how to play with friends over Wi-Fi, through a
tunnel or on a server.
