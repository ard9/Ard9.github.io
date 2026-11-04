---
title: Helat Player
description: An Android video player for language learning. Save the sentence you just heard as a flashcard with its audio, review it in a Leitner system, and role-play scenes with your own voice.
date: 2026-10-31
areas: [apps]
tags: [Android, Kotlin, Jetpack Compose, libVLC, Media3, Silero VAD, Language learning]
highlights:
  - value: 5 boxes
    label: Leitner flashcard review
  - value: EN + FA
    label: interface, with right-to-left layout
  - value: Any format
    label: playback powered by libVLC
status: In development
cover: /images/helat-player-cover.png
links:
  - label: Source code
    url: https://github.com/ard9/helat-player
  - label: Download the APK (Releases)
    url: https://github.com/ard9/helat-player/releases
  - label: Demo video (60 s)
    url: https://github.com/ard9/helat-player/blob/main/docs/media/helat-player-demo.mp4
---

## The idea

Watching films is one of the best ways to learn a language, but pausing, rewinding and
writing down lines breaks the flow. Helat Player keeps the film playing and turns the lines
you want to learn into study material.

## What it does

- **Plays almost anything.** Local files and direct links or streams in every format VLC
  supports, with aspect ratio modes, audio and subtitle track selection, and external SRT or
  VTT subtitles.
- **Saves lines as cards.** One tap saves the sentence being spoken with its audio clip, a
  frame of the video, the text and your own meaning. Times come from a subtitle file, else
  from the video's own subtitle track, else from the pauses around the sentence, found
  on the device with Silero VAD.
- **Reviews with a Leitner system.** Five boxes (every 1, 2, 4, 8 and 16 days). The picture,
  text and meaning start blurred so you listen first. You can record yourself and compare
  your voice with the original.
- **Searches subtitles.** Type a word and jump to every line that contains it.
- **Role-play.** Take turns with the actor over the next lines or a time range. On your
  lines the film goes quiet and your voice is recorded, then the scene plays back with your
  voice in place of the actor's.
- **Works in English and Persian**, including a right-to-left layout with the Vazirmatn font.
  Cards can be backed up to a ZIP file and restored later.

## Built with

Kotlin and Jetpack Compose for the app, libVLC for playback and Media3 for audio clipping.
Every push to `main` builds a signed APK with GitHub Actions and publishes it on the
Releases page.

## Limitations

The APK is built for 64-bit ARM phones only. Picture-based subtitles (PGS, VobSub) cannot be
read as text, and without any subtitles very long sentences may need their times adjusted
by hand.
