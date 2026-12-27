---
title: "AI agent protocols explained: MCP, ACP, A2A and ANP"
description: What each of the four main agent protocols does, how they differ, which of them have merged or changed in 2026, and how to choose between them. Every claim links to its source.
date: 2026-12-27
type: article
areas: [llm-agents]
tags: [MCP, A2A, ACP, ANP, Agents, Interoperability, Protocols]
level: Intermediate
---

An LLM agent on its own can only produce text. To be useful it has to **reach tools and data**
(a database, a calendar, a code repository) and, increasingly, **work with other agents** built
by other teams, frameworks or companies. Without a standard, every one of those connections is
a custom integration, which is hard to build, secure and maintain.

Four protocols are usually named as the answer, and they solve different problems:

- **MCP** connects an agent to tools and data. This is the *vertical* direction.
- **ACP** and **A2A** connect an agent to other agents. This is the *horizontal* direction.
- **ANP** adds identity and discovery for agents on the open internet.

This article explains each one, what has changed since the early 2025 surveys, and how they fit
together. The picture is current as of **27 December 2026**. These protocols move fast, so check
the linked sources before you build on a detail.

## At a glance

| | MCP | ACP | A2A | ANP |
|---|---|---|---|---|
| **Full name** | Model Context Protocol | Agent Communication Protocol | Agent2Agent Protocol | Agent Network Protocol |
| **Connects** | Agent to tools, data, prompts | Agent to agent | Agent to agent | Agent to agent across the open internet |
| **Started by** | Anthropic (Nov 2024) | IBM Research (Mar 2025) | Google (Apr 2025) | Open-source ANP community |
| **Built on** | JSON-RPC 2.0 over stdio or Streamable HTTP | HTTP with multimedia messages | JSON-RPC, gRPC or HTTP+JSON | W3C DIDs and web infrastructure |
| **Governance** | Agentic AI Foundation (Linux Foundation) | Merged into A2A (Aug 2025) | Linux Foundation, approved into the Agentic AI Foundation (Aug 2026) | Community project, W3C Community Group |
| **Status** | Spec `2026-07-28` | No longer developed separately | Spec `1.0.0` | Spec v1.2 released in part, some parts in draft |

## 1. MCP: the Model Context Protocol

**What it is.** Anthropic [introduced MCP on 25 November 2024](https://www.anthropic.com/news/model-context-protocol)
as an open standard for connecting AI assistants to the systems where data lives. Before MCP,
each new data source needed its own custom connector. MCP replaces those with one protocol.

**How it is organised.** MCP has three participants, described in the
[architecture overview](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture.md):

- The **host** is the AI application, such as Claude Code or Visual Studio Code.
- The host creates one **client** per server, and each client keeps a dedicated connection.
- A **server** is a program that provides context. It can run locally or remotely.

Servers expose three kinds of primitives. **Tools** are functions the model can call, **resources**
are data that provides context, and **prompts** are reusable templates. Messages are
[JSON-RPC 2.0](https://modelcontextprotocol.io/specification/2026-07-28/basic), carried over
either **stdio** for local processes or **Streamable HTTP** for remote servers.

A tool call looks like this (taken from the official documentation):

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "weather_current",
    "arguments": { "location": "San Francisco", "units": "imperial" },
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {}
    }
  }
}
```

**What changed in 2026.** The [`2026-07-28` specification](https://blog.modelcontextprotocol.io/posts/2026-07-28/)
is a significant revision:

- **Stateless core.** The `initialize` handshake and the session header are gone. Every request
  carries its own protocol version and capabilities, so any server instance can handle any
  request. In practice this should make MCP servers easier to scale behind a load balancer.
- **Optional discovery.** A client can call `server/discover` to learn a server's versions and
  capabilities, but it is not required.
- **Multi round-trip requests.** When a server needs more input, for example to ask the user a
  question, it returns `input_required` and the client retries with the answer. No long-lived
  stream is needed.
- **Tasks as an extension.** Long-running work moved into an official extension with polling.
- **Deprecations.** Roots, sampling and logging are deprecated, with at least twelve months
  before removal. The old HTTP+SSE transport is deprecated as well.

**Governance and adoption.** On 9 December 2025 Anthropic
[donated MCP to the Agentic AI Foundation](https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation),
a directed fund under the Linux Foundation. Anthropic, Block and OpenAI co-founded it. The
announcement reported more than 10,000 active public MCP servers and over 97 million monthly SDK
downloads, and listed ChatGPT, Cursor, Gemini, Microsoft Copilot and Visual Studio Code among the
adopters. These are Anthropic's own figures from December 2025.

## 2. ACP: the Agent Communication Protocol

**What it was.** IBM Research [launched ACP in March 2025](https://lfaidata.foundation/communityblog/2025/08/29/acp-joins-forces-with-a2a-under-the-linux-foundations-lf-ai-data/)
to power its BeeAI platform. A [2025 survey of the four protocols](https://arxiv.org/abs/2505.02279)
describes it as a REST-based protocol using MIME-typed multipart messages. It supports
synchronous and asynchronous, session-aware exchanges between agents built on different
frameworks.

**What happened next.** This is the part that older articles get wrong. On 29 August 2025 the
LF AI & Data Foundation announced that [ACP is merging into A2A](https://lfaidata.foundation/communityblog/2025/08/29/acp-joins-forces-with-a2a-under-the-linux-foundations-lf-ai-data/).
The ACP team wound down active development and contributed its technology to A2A, and IBM
joined the A2A Technical Steering Committee. The BeeAI platform now uses A2A instead of ACP,
and it offers adapters (`A2AServer` and `A2AAgent`) for moving between the two.

In practice, **ACP is no longer a separate choice**. It is still worth knowing because many
2025 articles and the early surveys treat it as one of four equal options, and its ideas
(simple HTTP, multimedia messages) live on inside A2A.

## 3. A2A: the Agent2Agent Protocol

**What it is.** Google [announced A2A on 9 April 2025](https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/)
with more than 50 launch partners. Its goal is to let independent agents, possibly from different
vendors and frameworks, collaborate without sharing memory, tools or context. Google lists five
design principles: agents collaborate as agents rather than as tools, it reuses existing
standards (HTTP, SSE, JSON-RPC), it is secure by default, it supports long-running tasks, and it
is modality-agnostic. Google presents A2A as **complementary to MCP**.

**Core concepts.** The [specification](https://a2a-protocol.org/latest/specification/) is built
around a few objects:

- **Agent Card.** A JSON document an agent publishes to describe its identity, capabilities,
  skills, endpoint and authentication requirements. This is how agents discover each other.
- **Task.** The unit of work. It has a unique ID and moves through a lifecycle with states such
  as `TASK_STATE_WORKING`, `TASK_STATE_INPUT_REQUIRED` and `TASK_STATE_COMPLETED`.
- **Message and Part.** One turn of communication, made of parts that hold text, files or
  structured data.
- **Artifact.** An output that a task produces.

A client sends a message with `SendMessage` or `SendStreamingMessage`, and then follows the task
with operations such as `GetTask`, `ListTasks`, `CancelTask` and `SubscribeToTask`. For work that
takes a long time, the agent can call a client webhook through push notifications.

**Version 1.0.** The spec defines three protocol bindings: JSON-RPC, gRPC and HTTP+JSON. The
[v1.0 release](https://a2a-protocol.org/latest/whats-new-v1/) cleaned up the earlier design. It
unified the part types, moved to cursor-based pagination, added multi-tenancy, removed the
insecure OAuth implicit and password flows, and added **signed Agent Cards** so a client can
verify who published a card.

**Governance and adoption.** The Linux Foundation
[launched the A2A project on 23 June 2025](https://www.linuxfoundation.org/press/linux-foundation-launches-the-agent2agent-protocol-project-to-enable-secure-intelligent-communication-between-ai-agents).
At its [one-year mark in April 2026](https://www.linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year)
the foundation reported more than 150 supporting organizations and integrations in Microsoft
Azure AI Foundry and Copilot Studio and in Amazon Bedrock AgentCore Runtime. It described
production deployments without naming specific ones. Later, a
[project proposal](https://github.com/aaif/project-proposals/issues/37) records that A2A was
approved as a Growth Stage project of the Agentic AI Foundation on 4 August 2026. That puts
**MCP and A2A under the same foundation**.

## 4. ANP: the Agent Network Protocol

**What it is.** ANP targets a different problem: how do agents that have never met find and
trust each other on the open internet, without a central platform? The
[project](https://github.com/agent-network-protocol/AgentNetworkProtocol/blob/main/README.md)
is open source under the `agent-network-protocol` GitHub organization, maintained by the ANP
community and licensed Apache-2.0.

**How it works.** ANP reuses existing internet infrastructure and adds:

- An **identity and encrypted communication layer** based on W3C Decentralized Identifiers
  (DIDs). Its own DID method is `did:wba`, a web-based DID method (ANP-03), and ANP-02 defines
  authentication for both `did:wba` and `did:web`.
- An **application protocol layer** with an agent description format (ANP-07), and discovery
  both by publishing at a `.well-known` address and by registering with search agents (ANP-08).

The survey positions ANP as the basis for open agent marketplaces. As the README states, a
meta-protocol for negotiating how agents talk (ANP-06) is still a draft.

**Status, honestly.** According to the README, parts of the specification are released at v1.2
(ANP-02, 03, 04, 07 and 08), while authorization (ANP-05) and payments (ANP-10) are drafts. The
related [W3C AI Agent Protocol Community Group](https://www.w3.org/community/agentprotocol)
hosts an ANP white paper and drafts, but a Community Group is **not** a W3C standard. In the
sources I read, I did not find foundation governance or large-vendor adoption announcements for
ANP comparable to MCP and A2A. It is the most forward-looking of the four, and the least settled.

## How they fit together

The four protocols are layers more than competitors. The 2025 survey proposed a staged adoption
path: start with MCP for tool access, add agent-to-agent messaging with ACP and then A2A, and
move to ANP for open, cross-platform markets. That survey was written before ACP merged into
A2A, so today the path is shorter.

```text
        ANP    identity and discovery across the open internet
         |
        A2A    agent  <-->  agent   (tasks, messages, artifacts)
         |
        MCP    agent  <-->  tools, data, prompts
```

Both official sources say the same about the two main protocols: the
[A2A launch post](https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/)
and the Linux Foundation's
[one-year release](https://www.linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year)
call them complementary. In the Foundation's framing, MCP covers how agents connect to tools
and data, and A2A covers how agents communicate with each other across organizations.

## Which one should you use?

This is my own reading of the sources, not an official recommendation.

| Your situation | Start with |
|---|---|
| One agent that needs your database, files or APIs | **MCP** |
| Several agents, possibly from different teams or vendors, that must delegate work to each other | **A2A** (and MCP for each agent's own tools) |
| You use IBM BeeAI or older ACP code | Migrate to **A2A**, using the BeeAI guide |
| Agents from unrelated organizations that need to prove identity without a shared platform | Watch **ANP**, and prototype with it |
| Everything runs inside one process or one framework | Neither, a plain function call is enough |

The last row matters. A protocol is overhead. If your agents live in the same codebase, a
direct function call is simpler, faster and easier to debug than any network protocol.

## Security notes

Connecting an agent to tools and to other agents widens its attack surface. A few points that
the specifications themselves make:

- **MCP.** The [2026-07-28 release](https://blog.modelcontextprotocol.io/posts/2026-07-28/)
  tightened authorization. Authorization servers return the issuer (`iss`) and clients must
  validate it, and Client ID Metadata Documents are preferred over Dynamic Client Registration.
  The spec also warns that the `clientInfo` and `serverInfo` fields are **self-reported and must
  not be used for security decisions**.
- **A2A.** Agent Cards declare their authentication schemes, which include API keys, HTTP
  auth, OAuth 2, OpenID Connect and mutual TLS. Signed Agent Cards let a client check the
  publisher of a card.
- **ANP.** Authentication builds on W3C DIDs (`did:wba` and `did:web`) rather than on an
  account with a single platform.

None of these protocols removes the need to treat tool output and messages from other agents
as untrusted input. A tool description or an agent's reply can still carry instructions meant
to manipulate your model, so validate, scope permissions narrowly and log what agents do.

## Summary

- **MCP** is the standard way to give an agent tools and data. It is the most widely adopted,
  and its 2026 revision made it stateless.
- **A2A** is the standard way for agents to delegate work to each other. It is at v1.0 and it
  absorbed ACP.
- **ACP** is now history. Read about it, but build on A2A.
- **ANP** is the open-internet identity and discovery layer. It is promising but still maturing.
- MCP and A2A complement each other, and as of August 2026 they sit under the same foundation.

## Sources

All pages were checked in November and December 2026.

**MCP**
- [Introducing the Model Context Protocol](https://www.anthropic.com/news/model-context-protocol), Anthropic, 25 November 2024
- [Donating MCP and establishing the Agentic AI Foundation](https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation), Anthropic, 9 December 2025
- [The 2026-07-28 Specification](https://blog.modelcontextprotocol.io/posts/2026-07-28/), MCP blog
- [Specification overview, 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic)
- [Architecture overview](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture.md)

**ACP**
- [ACP joins forces with A2A under the Linux Foundation's LF AI & Data](https://lfaidata.foundation/communityblog/2025/08/29/acp-joins-forces-with-a2a-under-the-linux-foundations-lf-ai-data/), 29 August 2025

**A2A**
- [Announcing the Agent2Agent Protocol (A2A)](https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/), Google Developers Blog, 9 April 2025
- [Linux Foundation launches the Agent2Agent Protocol project](https://www.linuxfoundation.org/press/linux-foundation-launches-the-agent2agent-protocol-project-to-enable-secure-intelligent-communication-between-ai-agents), 23 June 2025
- [A2A Protocol surpasses 150 organizations](https://www.linuxfoundation.org/press/a2a-protocol-surpasses-150-organizations-lands-in-major-cloud-platforms-and-sees-enterprise-production-use-in-first-year), Linux Foundation, 9 April 2026
- [A2A specification](https://a2a-protocol.org/latest/specification/) and [What's new in v1.0](https://a2a-protocol.org/latest/whats-new-v1/)
- [A2A project proposal to the Agentic AI Foundation](https://github.com/aaif/project-proposals/issues/37), approved 4 August 2026

**ANP**
- [AgentNetworkProtocol README](https://github.com/agent-network-protocol/AgentNetworkProtocol/blob/main/README.md)
- [W3C AI Agent Protocol Community Group](https://www.w3.org/community/agentprotocol)

**Survey**
- Ehtesham, Singh, Kumar and Gupta, [A survey of agent interoperability protocols: MCP, ACP, A2A, and ANP](https://arxiv.org/abs/2505.02279), arXiv:2505.02279
