# Future version: multi-paradigm co-authoring

**Status:** product and research direction. This document describes a possible future version of PMaker. It is not a specification of the current implementation, and it deliberately does not freeze the core data model or operation API.

## 1. Direction

PMaker could evolve from an HTML-slide editor into a presentation authoring environment that understands the structure and reasoning behind a presentation.

The central idea is to make the **.pmaker document** the canonical intermediate representation of the presentation itself. It should contain the structured presentation model, its relationships and dependencies, the required assets, and the global presentation theme. The rendered slides would be a projection of this model, rather than the primary source of truth.

This would enable different authoring interfaces to operate on the same underlying presentation:

- a holistic conversational interface, where the user describes and refines the presentation through a chat;
- a structured, staged interface, where the user works explicitly on concepts, content, and visualisation.

The two approaches should not be implemented as separate presentation engines. They should be different interaction paradigms over the same document, core operations, AI capabilities, and rendering pipeline.

## 2. Interaction paradigms

### Paradigm 1 — holistic conversational co-authoring

The user interacts with an AI assistant through a presentation-level conversation. They can ask it to create a deck, revise a section, change the narrative, improve an explanation, or update the visual style.

The interface does not require the user to navigate explicit authoring stages. The AI can internally work across the conceptual, content, and visual layers, while the user sees a coherent whole-presentation feedback loop.

The assistant should still operate on the same structured model as the staged paradigm. A conversational request should not bypass the core or directly mutate the rendered DOM: it should be translated into validated model operations and proposals.

### Paradigm 2 — structured multi-stage co-authoring

The user works through three connected stages:

1. **Concept planning:** define the ideas, their hierarchy, their relationships, and the narrative progression.
2. **Content creation:** turn those ideas into the actual information that the presentation communicates.
3. **Visualisation and rendering:** organise the content into slides and visual elements, then apply the global theme and render the result.

The stages are distinct views of one shared presentation model, not independent documents or disconnected wizards.

Two navigation variants are worth comparing:

- **2A — sequential:** the user progresses through the stages in order. Earlier stages are normally completed before moving forward.
- **2B — flexible:** the user can move between stages, revisit earlier decisions, and refine any part of the presentation at any time.

The difference between 2A and 2B is primarily the degree of navigation freedom and how the interface communicates the consequences of revisiting previous work. Both variants use the same underlying model and operations.

## 3. The three authoring stages

### 3.1 Concept planning

This stage captures what the presentation is about and how its ideas relate to one another.

A concept can represent a main idea, supporting idea, subtopic, argument, question, or other meaningful unit in the narrative. Concepts may have hierarchical relationships, but the model should not assume that every relationship is a simple parent-child relation. An idea may support, qualify, contrast with, depend on, or provide an example for several other ideas.

A graph-oriented interface is a promising direction for this stage. It could let users create and connect concept nodes, inspect the overall structure, and reorganise the narrative visually. The graph should communicate semantic relationships, not merely provide a free-form canvas.

This is an initial UI hypothesis, not a settled data-model decision. In particular, the following remain open:

- which relationship types are needed and which are user-defined;
- whether the graph is the canonical representation or only one view of a richer model;
- how hierarchy, narrative order, grouping, and cross-links should coexist;
- how large graphs should be navigated without becoming difficult to understand;
- how graph layout and node positions should be separated from the semantic relationships themselves.

The stage should capture enough context to guide later work, such as the audience, purpose, desired outcome, scope, and intended narrative progression.

### 3.2 Content creation

This stage develops the actual material that communicates the concepts.

Content items may include:

- claims, arguments, explanations, definitions, and summaries;
- examples, analogies, evidence, data, and references;
- quotations, key facts, and supporting details;
- requirements for charts, diagrams, illustrations, images, or other visual material.

A content item should be able to support or elaborate on one or more concepts. Conversely, a concept may be supported by several content items. This should not be restricted to a one-to-one mapping.

The content layer should remain flexible. It is too early to impose a rigid taxonomy that would make unusual presentation types difficult to express. The core should be able to represent structured information while leaving room for custom content and future component types.

The user and AI should be able to create, revise, split, merge, reorder, and connect content items. The exact operations and their constraints belong to the still-open core design.

### 3.3 Visualisation and rendering

This stage turns content into a concrete slide sequence and visual composition.

It includes the decisions that make information understandable on slides: slide boundaries, grouping, layout, position, size, alignment, hierarchy, typography, charts, diagrams, illustrations, and progressive reveals or animations.

The user-facing workflow may feel like a rendering step: choose or refine the global theme and see the presentation rendered. However, the visual model still needs to represent slide composition and layout. If those decisions are not represented, they would be hidden inside renderer heuristics or lost entirely, making the result difficult to inspect and edit.

The global theme is therefore a separate, document-level design system. It can define shared visual tokens and defaults such as:

- colour palette and semantic colour roles;
- typography families, scales, weights, and line heights;
- spacing and sizing scales;
- borders, radii, shadows, and surface treatments;
- animation and transition defaults.

Changing the global theme in PMaker should update the presentation consistently without rewriting its conceptual or content structure. Theme selection is not a substitute for the slide-specific composition model.

## 4. A shared, dependency-aware presentation model

All paradigms should operate on one persistent model with stable identities for concepts, content items, slides, visual elements, and other relevant objects.

The model should support explicit many-to-many relationships. For example:

- one concept can be developed by multiple content items;
- one content item can support multiple concepts;
- a content item can appear in more than one visual element;
- one visual element can combine information from multiple content items;
- a slide can contain many visual elements with different roles and dependencies.

A dependency graph is a plausible way to represent these relationships, but its exact structure and semantics remain open.

### Element-level impact and invalidation

Dependencies should be tracked at the smallest meaningful level, including individual visual elements rather than only whole slides or sections.

When an upstream concept or content item changes, the system should identify which dependent items may now be outdated. It should not silently overwrite or delete those elements. Instead:

1. preserve the current downstream elements;
2. mark affected elements as potentially outdated;
3. explain which upstream change caused the invalidation;
4. let the AI propose targeted updates;
5. allow the user to accept, edit, or reject each proposal.

Deletion should also account for multiple dependencies. Removing one source should not delete a downstream element that is still justified by another active source. The precise rules for invalidation, reconciliation, and deletion are part of the core design work still to be done.

This behaviour is important both for practical authoring and for the research question of whether users can understand and predict the consequences of changing earlier decisions.

## 5. The .pmaker file as the canonical intermediate format

The target direction is for a .pmaker file to store the structured intermediate representation itself, together with the global theme and all required assets. It should be self-contained and portable.

An illustrative archive could look like this:

~~~text
presentation.pmaker
├── deck.json
├── model/
│   ├── concepts
│   ├── content
│   ├── visual-elements
│   └── dependencies
├── theme.json
├── assets/
│   ├── images/
│   ├── fonts/
│   └── media/
└── custom/
    └── components/
~~~

This layout is only a way to communicate the separation of concerns. It is not a proposed final schema, and the file names, serialisation format, and division into files should be decided only after the core model has been designed.

The key properties are more important than the archive layout:

- the presentation model is the source of truth;
- the theme is part of the document and can be edited in PMaker;
- assets needed by the presentation are stored with the document;
- the renderer produces the visible slides from the model and theme;
- saving and reopening a document preserves the same structured model and relationships.

The PMaker application's own Light/Dark/System interface appearance remains separate from the presentation's global theme.

## 6. Rendering pipeline and editing boundary

A possible high-level pipeline is:

~~~text
Authoring interface (Paradigm 1, 2A, or 2B)
                    |
                    v
             Core operations
                    |
                    v
       Canonical presentation model
          + dependency information
          + global presentation theme
                    |
                    v
                 Renderer
                    |
                    v
            HTML / CSS / SVG
                    |
                    v
          Preview / player / export
~~~

The renderer should be a distinct subsystem. It consumes the structured model and theme and produces HTML, CSS, SVG, and any required runtime behaviour for previewing, presenting, or exporting the deck.

The rendered DOM is an output, not the canonical editable state. Visual editing should update the underlying model through core operations and then render the result again. This avoids having the editor and renderer maintain conflicting sources of truth.

Some content may still need escape hatches:

- native text, shapes, charts, and diagram primitives can be represented as structured editable elements;
- imported SVG artwork may initially be treated as one movable and resizable object, while natively created SVG primitives could support finer-grained editing;
- custom HTML or embedded content can be represented as an atomic component whose outer placement is editable even when its internal implementation is not.

The exact component system and the boundary between native elements and custom content remain open.

## 7. AI and core responsibilities

The AI should not be the authority that directly edits document files or the rendered DOM. It should propose changes expressed in terms of the presentation model.

The core should be responsible for:

- validating proposed changes against document invariants;
- applying accepted operations to the canonical model;
- maintaining stable identities and relationships;
- detecting impacted dependencies;
- preserving existing downstream work when changes invalidate it;
- exposing enough information for the interface to explain and review proposals.

The same core operations should be usable from the conversational interface and the staged interface. This is necessary both for architectural consistency and for a fair comparison of the interaction paradigms.

No command format, patch format, transaction model, undo/redo strategy, or AI protocol is selected yet.

## 8. Research and evaluation implications

The multi-paradigm architecture makes it possible to compare interaction approaches while keeping the underlying capabilities as consistent as possible.

A controlled comparison should use the same presentation task, document model, renderer, AI capability, and output constraints. The conditions would differ in the interaction paradigm:

- holistic conversational authoring;
- sequential staged authoring;
- flexible staged authoring.

Possible evaluation dimensions include:

- presentation quality and completeness;
- time, effort, and task success;
- user control, transparency, and perceived predictability;
- cognitive workload and satisfaction;
- ability to understand dependencies and predict which elements become outdated after a change.

The dependency-aware model is particularly relevant to the last dimension. For example, users could be asked to predict which content items or visual elements are affected by a change to a concept, and those predictions could be compared with the dependency graph's actual impact analysis.

The goal is not to assume that the most structured interface is automatically better. The study should identify when exposing intermediate stages and dependencies helps users, and when the conversational abstraction is more efficient.

## 9. Open design work — deliberately not decided yet

The following are explicit open questions. This document records the direction without prematurely resolving them.

1. **Canonical data model:** should concepts, content, visual elements, and dependencies be stored as separate typed collections, as one heterogeneous graph, or as a hybrid?
2. **Concept graph:** which node and edge types are necessary? Is the graph the canonical semantic model, a user interface over it, or both?
3. **Core operations:** what are the primitive operations exposed to the UI and AI? How should compound operations, validation, transactions, undo/redo, and partial acceptance work?
4. **Dependency semantics:** how are multiple parents, derived content, shared visual elements, stale states, and deletion handled precisely?
5. **Visual model:** what is the right abstraction for slide composition, layout constraints, grouping, charts, diagrams, animations, and reusable components?
6. **Theme system:** which values are global tokens, which can be overridden locally, and how should theme changes interact with authored visual decisions?
7. **Custom content:** how should HTML, SVG, embedded content, and third-party components coexist with native structured elements?
8. **Compatibility and migration:** how should existing HTML-based .pmaker documents coexist with or migrate to the future intermediate format?

The next architectural step should be to explore and compare candidate data models and operation systems, especially the graph-based representation for the conceptual stage. Implementation should follow only after those foundations are sufficiently understood.

## 10. Current implementation boundary

The current PMaker prototype is still an HTML-slide editor. Its .pmaker archive contains the existing manifest and slide/resource files; the structured intermediate representation described here has not been implemented.

This proposal does not change the current document format, introduce a partial new schema, or commit the project to a particular graph library or core API. It is a direction for a future multi-paradigm version, to guide later design decisions without constraining them prematurely.
