---
title: Audio8 TTS for Persian and Central Kurdish
description: Open fine-tunes of the Audio8 0.6B text-to-speech model for Persian and Central Kurdish (Sorani), with zero-shot voice cloning, trained on a single Colab GPU and published on Hugging Face.
date: 2026-10-26
areas: [speech-audio]
tags: [TTS, Voice cloning, Fine-tuning, Persian, Kurdish, Hugging Face, Colab]
highlights:
  - value: 31.6 h
    label: Persian training audio after filtering
  - value: 0.6B
    label: parameters, both DualAR branches trained
  - value: "2"
    label: languages, Persian and Central Kurdish
status: Published
links:
  - label: Persian model on Hugging Face
    url: https://huggingface.co/ArminRahimi/Audio8-TTS-Persian
  - label: Kurdish (Sorani) model on Hugging Face
    url: https://huggingface.co/ArminRahimi/Audio8-TTS-Kurdish-Sorani
  - label: Source code and samples
    url: https://github.com/ard9/Audio8-Persian-TTS
  - label: Open the fine-tuning notebook in Colab
    url: https://colab.research.google.com/github/ard9/Audio8-Persian-TTS/blob/main/notebooks/Audio8_Persian_Finetune.ipynb
---

## The problem

Audio8 TTS is a 0.6B-parameter multilingual text-to-speech model with zero-shot voice
cloning, but Persian and Central Kurdish are not among its supported languages. This
project adapts it to both, using only free or low-cost hardware, and releases the weights
and the full pipeline so others can reproduce or extend the work.

## What I built

- **A Persian fine-tune (v0.2).** Trained on 31.6 hours of filtered audio from Mana-TTS and
  GPTInformal-Persian (both CC0): 7,000 steps over 2 epochs on a single T4 on Google Colab,
  with 8-bit AdamW and both DualAR branches trained. To my knowledge it is the first public
  Persian adaptation of Audio8.
- **A Central Kurdish (Sorani) fine-tune.** Started from the Persian model, since the two
  languages share most of their script, and trained on about 35 hours of read speech from
  three speakers.
- **A reusable pipeline.** A Colab notebook covers data preparation, training, per-checkpoint
  audio samples, testing, export and upload to the Hub. Training resumes from checkpoints
  stored on the Hub, so a disconnected session does not lose progress.
- **Text normalisation for each language.** Persian letter and digit normalisation, and a
  Sorani normaliser that keeps the Sorani letters and spells numbers out in Kurdish.
- **Fixes to the upstream training script,** which did not run on a single GPU as published:
  a missing DeepSpeed config, unsupported gradient checkpointing, wrongly scaled gradients
  under accumulation, and bf16-only weights that rounded away small updates.

## Results and limits

On the held-out set the Persian model reaches an eval loss of 8.00 at step 7,000, and every
test sentence ended cleanly. The speech is intelligible, but prosody still sounds somewhat
robotic. I have not yet measured CER or run a listening study, so quality claims rest on
listening alone. The data is mostly a single speaker, so voice variety is limited and cloning
unseen voices is weaker than in the base model's supported languages. There is no
grapheme-to-phoneme step, so short vowels and the ezafe can be mispronounced.

## Licences and responsible use

The Persian model is released under Apache-2.0. The Kurdish model is **non-commercial only**
(CC BY-NC 4.0) because its training data is CC BY-NC-ND 4.0. Both can imitate voices, so
only clone a voice with the speaker's consent and disclose synthetic audio.
