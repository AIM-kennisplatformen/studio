# 1. Context

This chapter explains why Studio exists, who it is for and what surrounds it. After reading it you can say which problems Studio is meant to solve, which outside systems it depends on and how much of the aim works today.

The sections "Purpose" and "Three problems and their design aims" are [Marijn Siebel's September 2026 text](../software-guidebook-instructions/sources/guidebook-teammate-contributions.md#context), shortened and with spelling and grammar corrected. They describe what the platform is meant to do. [What exists today](#what-exists-today) compares them with the code.

## Purpose

Studio is an interactive knowledge platform that combines a domain-specific knowledge graph with AI-driven information retrieval. The application combines the "human in the loop" design principle, by curating data and information via domain experts on the ingestion side, with the emerging possibilities of generative artificial intelligence on the output side. In this way it aims to provide intuitive and easy access to data and information stored across different source databases.

It also aims to enable non-expert users to explore complex topics and connected data through an intuitive user interface, receiving evidence-based and verifiable answers, backed by curated expert knowledge and information. The design intends to make otherwise hard to obtain data and information accessible in the context of where and when non-expert users need it.

For this, a knowledge graph is manually constructed, based on qualitative research such as interviews with domain experts, surveys and UX testing. This model provides context to a large language model (LLM) through retrieval-augmented generation (RAG): the application first retrieves relevant texts and then lets the model answer from them. The domain-specific concepts and relationships in the graph are also a "roadmap" in the user interface. They let users explore, and they give context to the information needed to answer their questions.

## Three problems and their design aims

The scenarios below are Marijn's examples. They illustrate the problem and are not working features.

### High access thresholds

For non-expert users, the thresholds to access information about their own organisation, projects, themes, expertise or problem domains are often high. It takes a lot of navigation and clicks, going back and forth through folders and teams in Microsoft SharePoint. Or the information is hidden by the overly complex and archaic user interfaces of ERP, CRM or e-HRM systems, each with its own individual interface. Or you simply do not know where to look, and it takes weeks of (luke)warm networking to find out where to look or who to talk to.

The aim is one single interface from which you can access multiple data sources, connected by the knowledge graph. The graph is tailored to the use cases and user stories of a specific domain. The interface has two main parts: a chat, and next to it a visualisation of the knowledge graph, by which the user can navigate the connections between data and information.

Take for example a project lead in a large organisation who wants to know which employee has worked how many hours on a certain project, and how many hours remain. Often the project lead needs to ask an ERP expert to pull the data out of the ERP. In a less bad scenario, the project lead has learned to click through an often overly complicated and archaic interface. With a central landing platform where this data is connected as a process or scenario, the project lead only needs to ask the question in the chat, and the application does the rest. In this way the application lowers the thresholds of labour-intensive user interfaces and gatekeepers.

### Answering questions requires exploration

One of the assumptions behind the application is that many questions require exploration and that many answers lead to new questions. Straightforward questions might not need much exploration. How many vacation days you have left is a simple number. But many other questions require different pieces of information to be related to each other, so that the person asking can interpret them and form an answer.

Take policy makers on energy poverty who work for a municipality. They might want to know what other municipalities are doing to counter it. To start from an overview of general paths, directions and themes, and then narrow down to intervention strategies that fit the specific problem and circumstances, requires interactive exploration and interpretation of different kinds of information. This is very time-consuming and often requires a lot of domain expertise.

The same problem exists for the employee who wants to know which partners the organisation works with in the energy sector. An overview of the projects with an interesting partner might lead the employee to the right contact much faster.

Isolated data and information do not have meaning. In the project lead's example, a number means nothing if it is not placed in context: these are hours worked, by this employee, on this project. The same number would mean something else for another project or another employee. And that is a relatively simple question. Imagine the same project lead needing a data scientist for a project in the energy sector, with experience in training neural networks and preferably in grid management. Finding colleagues with the right profile takes assessment and interpretation. Previous employers, recent projects and the department where a person works could all contribute.

The application is meant to help in two ways. It visualises the "data and information landscape" with an interactive knowledge graph, where the user can narrow or broaden the paths and directions of needed information. And in the chat the user can ask follow-up questions and brainstorm with the model on relevance, ideas and reflection.

It is then up to the user to decide when there is enough information to act. The information does not need to be 100% complete or accurate all the time. It needs to be enough for the user to act faster than without the application.

### Information is far away

Data and information about a topic might be scattered among many places and people. Take policy makers on energy poverty in Europe. Through their social network they can share experiences, knowledge and sometimes data. But there are many different approaches and methods all over Europe, applied by national, regional and local government. Many NGOs are involved, and research institutions publish scientific articles on the subject. Sharing and accessing all of this is currently (humanly) impossible for these policy makers.

The same holds for the employee in an organisation. Departments often do not share knowledge and expertise in an interactive and continuous way, which leads to working at cross purposes, missed opportunities and delays. This is a social distance: if you do not work in related fields, you do not know what others are working on and with whom they collaborate.

Combining the knowledge graph with RAG should reduce this distance. The knowledge graph is a database, a map that connects the data in a meaningful way per use case, and a filter and structure for the RAG input. By navigating it, the user can broaden or narrow the context that the model receives. Its structure also allows different source databases to be connected. So instead of networking and searching the internet for disconnected pieces of information, the user finds this relational context already mapped to a certain degree, and refines and interprets it with the model in the chat.

The policy maker can navigate the graph towards a specific target group, say elderly citizens, combined with a specific intervention strategy, say financial interventions, to understand what keeps this group from applying for existing renovation funding. Navigating towards this specificity selects more specific context for the model, which makes the answers more specific and better traceable.

## What exists today

Studio offers the two parts Marijn describes, a chat and a graph, and answers questions from one source: a collection of PDF documents about energy poverty that curators maintain in another system, the Literature Platform.

No ERP, HR, SharePoint or CRM connector exists, in Studio or in the Literature Platform. The organisational examples describe the intended reach, not an integration.

The graph in Studio is a fixed set of 13 topics, not yet the domain model described above. No repository records where the 13 topics came from. The municipal example matches the subject of the documents, but no topic stands for elderly citizens or financial interventions, so a user reaches that question only by typing it. Users cannot open a cited text to verify an answer. [Functional overview](02-functional-overview.md) goes through the differences.

## Stakeholders

| Stakeholder | Interest (Marijn's words, shortened) | Touches Studio |
|---|---|---|
| Non-expert users | Intuitive and easy access to scattered information on one domain or use case | Use it |
| Larger organisations | Easy access for employees to information held in different expert systems | Intended customers. No other organisation than the energy-poverty project appears in the repositories |
| Research institutions, departments and projects | Fast access to literature and project documents, and information sharing | Intended customers, as above |
| Curators | Pre-selected domain experts who maintain the quality of the data in the graph database | Do not use Studio. They work in the Literature Platform |
| IT operations | Deploy, maintain and monitor the system | Run it |
| Development team | Not in Marijn's list | Change it |

Marijn's table of users ends with an unfilled "..." row, so he leaves open which further user groups exist. Curator is his term. The Literature Platform's repository says editor or operator. The repositories do not record who chooses curators or how a person receives the editor role.

## System context

![System context of Studio: a non-expert user and a curator, the Literature Platform, the Identity Provider, the Model Provider, Langfuse and the Feedback Survey](diagrams/01-system-context.svg)

[PlantUML source](diagrams/01-system-context.puml)

| Neighbour | What it is and what crosses the boundary |
|---|---|
| Non-expert user | Asks questions and clicks topics. Signs in through the Identity Provider first. |
| Curator | Maintains the document collection in the Literature Platform's upload application. Never touches Studio. |
| Literature Platform | A separate system, built from [database-builder-scepa-rs](https://github.com/AIM-kennisplatformen/database-builder-scepa-rs). It holds the upload application, the ingestion pipeline, the TypeDB database of document records, the Qdrant store of text passages and the literature MCP server. The MCP server queries TypeDB and Qdrant. Studio calls only the MCP server, with one tool, `search_literature`. It never connects to TypeDB or Qdrant. |
| Identity Provider | Authentik, over OpenID Connect. Confirms who the user is. Studio checks no role afterwards, so everyone the provider admits can use Studio. |
| Model Provider | Any chat service with an OpenAI-compatible API. Studio reads the endpoint, model name and key from its environment settings, sends the question, recent messages and evidence, and streams the answer back. Marijn names Nebius, a cloud provider that hosts open-source models. The Literature Platform's configuration also defaults to it, for embeddings. Which provider an environment uses is set there and not recorded in this repository. |
| Langfuse | Stores traces of model calls and a few interaction events. |
| Feedback Survey | A Microsoft Forms page that the "Give feedback" button opens in a new tab. Studio sends it nothing. |

One more service receives data without being drawn. The `mcp-use` library that Studio uses sends usage events, including the text of questions, to its makers' analytics service unless a setting turns that off. [External interfaces](07-external-interfaces.md#what-leaves-studio) has the details.

Marijn's text also lists Zotero. No repository uses Zotero while running. Documents enter the collection by upload, so Zotero is not a neighbour. [External interfaces](07-external-interfaces.md) describes each contract.

## Reasons Marijn recorded

These are his stated reasons. The repositories confirm none of them, and [Decision log](14-decision-log.md) says which other reasons exist.

| Choice | His reason | Today |
|---|---|---|
| TypeDB | "Intuitive, direct and rich knowledge graph modelling/programming". It situates documents in a domain context. | TypeDB sits behind the Literature Platform and holds bibliography records and three topic tags, not the domain model he describes. See [D14](14-decision-log.md#d14-typedb-and-qdrant-behind-the-literature-platform). |
| Qdrant | "Open source, convenient API". It links documents to their vectorised text for RAG. | Same place. One hash links a document to its passages. |
| Cloud models | Cloud hardware runs market-leading models with "significantly better performance" than local ones. Any open-source model, or a commercial one with an API key, is supported. | Studio takes any OpenAI-compatible endpoint. No comparison with local models exists, and the repository records no list of tested models. See [D13](14-decision-log.md#d13-one-openai-compatible-model-endpoint). |
| Langfuse | Debugging, analytics, cost tracking, and UX and data-science research on accuracy and user satisfaction. | Tracing works. The repositories hold no analysis, scores or cost reports. See [D12](14-decision-log.md#d12-langfuse-for-tracing). |
| Authentik | "Open-source, self-hosted identity provider that supports OAuth/OpenID Connect". | Studio signs in through OpenID Connect. Where Authentik runs is not in the code. See [D6](14-decision-log.md#d6-authentik-for-sign-in). |

Marijn also assumes that the graph is pre-created and relatively static, that literature is indexed in Zotero, and that network access to external services exists. The first holds, because Studio loads its graph file once at start-up. The second no longer holds. The third holds and is needed.

Marijn's technology list names LangChain, MCP, Langfuse, Docker, Pixi and Docker Compose, plus Qdrant, TypeDB, Zotero and a JSON graph for data. Most of it holds. Studio runs in containers started by Docker Compose, which he gives as the deployability goal. Pixi manages the backend. The list also names sentence-transformers, which Studio does not use because embedding happens in the Literature Platform, and Zotero, covered above. It omits PostgreSQL and Redis, which hold Studio's chat data. [Software architecture](06-software-architecture.md) and [Deployment](11-deployment.md) carry the current picture.

Marijn also ranks quality goals: usability for non-expert users first, responsiveness through streaming second, flexibility across model providers fourth and containerised deployment fifth. The archive does not show his third goal. [Quality attributes](03-quality-attributes.md) holds them with their scenarios and measures.

## Risks

| Risk (Marijn) | His mitigation | Today |
|---|---|---|
| The model provider is unavailable and users get no answers | Support several providers, handle errors gracefully | One provider is configured, with no failover. When a question fails, the user sees no error. With the root topic selected nothing appears, and with another topic selected Studio stores an empty answer. |
| Qdrant holds no content, so answers carry no text citations | Document the ingestion requirements | Studio does not talk to Qdrant. A missing collection stops the literature search server at start-up. An empty one returns no sources, and the prompt tells the model to say that no relevant evidence exists. The ingestion requirements belong to the Literature Platform. |
| Session data is lost on restart | Document it, consider persistent storage | Outdated. Chat history lives in PostgreSQL and survives restarts. The active session, selected topic and replay answers sit in memory and do not. See [Software architecture](06-software-architecture.md). |

The model writes the citations and Studio checks none of them. A reference can be wrong, and users cannot open the cited text to check. [Functional overview](02-functional-overview.md) lists this under limitations.

Previous: [Index](00-index.md) · Next: [Functional overview](02-functional-overview.md)
