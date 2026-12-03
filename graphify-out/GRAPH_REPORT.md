# Graph Report - Engine + Agent + Server  (2026-09-18)

## Corpus Check
- 59 files · ~34,823 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 50 file(s) not represented in the graph (top: .css 34, (none) 9, .json5 2)

## Summary
- 601 nodes · 2133 edges · 22 communities (20 shown, 2 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 19 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Engine Core Types & Events
- Rules & Card Utilities
- Settlement & Scoring Tests
- Agent Strategy Scoring (Guizhou)
- GameEngine Action Flow
- Scoring Rule Config & Patterns
- GameRoom Realtime Sessions
- Online Protocol & Server Entry
- Engine Agent Interface
- Agent Decision Service
- Command Dispatch & Messages
- LLM Model Providers
- GameSession Lifecycle
- Player View Projection
- Room Management
- Agent HTTP Service
- Decision Service & Rules Memory
- Prompt & Strategy Profiles
- GameRoom Test Harness
- Fallback Agent Selection
- Server Configuration
- JSON5 Type Declarations

## God Nodes (most connected - your core abstractions)
1. `PlayerId` - 99 edges
2. `Card` - 64 edges
3. `GameEngine` - 49 edges
4. `GameRoom` - 46 edges
5. `DecisionSnapshot` - 36 edges
6. `cardEq()` - 35 edges
7. `cardKey()` - 32 edges
8. `Action` - 24 edges
9. `cardSort()` - 19 edges
10. `cardsToCountMap()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `makeRequest()` --calls--> `createAgentDecisionRequest()`  [EXTRACTED]
  Agent/algorithm/algorithm.test.ts → Engine/agent/protocol.ts
- `conservativeTileDanger()` --calls--> `cardEq()`  [EXTRACTED]
  Agent/algorithm/guizhou-v3.ts → Engine/types/card.ts
- `conservativeTileDanger()` --calls--> `cardKey()`  [EXTRACTED]
  Agent/algorithm/guizhou-v3.ts → Engine/types/card.ts
- `conservativeTileDanger()` --calls--> `cardsToCountMap()`  [EXTRACTED]
  Agent/algorithm/guizhou-v3.ts → Engine/types/card.ts
- `decideConservativeV3()` --calls--> `cardEq()`  [EXTRACTED]
  Agent/algorithm/guizhou-v3.ts → Engine/types/card.ts

## Import Cycles
- None detected.

## Communities (22 total, 2 thin omitted)

### Community 0 - "Engine Core Types & Events"
Cohesion: 0.06
Nodes (94): ProjectedHand, ChickenRules, ChickenRulesOverrides, createChickenRules(), SUITS, validateBoolean(), validateCard(), validateChickenRules() (+86 more)

### Community 1 - "Rules & Card Utilities"
Cohesion: 0.07
Nodes (72): isResponsibilityChickenClaim(), allVisibleCards(), calculateShanten(), calculateUkeireMetrics(), CandidateFeatureContext, createCandidateFeatureContext(), emptyFeatures(), extractCandidateFeatures() (+64 more)

### Community 2 - "Settlement & Scoring Tests"
Cohesion: 0.07
Nodes (43): artifacts_evaluation_chicken, artifacts_evaluation_chicken_chickenmetrics, DEFAULT_CHICKEN_RULES, DEFAULT_SCORING_RULES, getPatternScore(), calcResponsibilityJiAdjustments(), isSuGuaDou(), calcPatternScore() (+35 more)

### Community 3 - "Agent Strategy Scoring (Guizhou)"
Cohesion: 0.10
Nodes (40): makeRequest(), tiao1, tong5, tong9, CONSERVATIVE_V2_WEIGHTS, conservativeV2ChickenAdjustment(), decideGuizhou(), GUIZHOU_ALGORITHM_VERSION (+32 more)

### Community 4 - "GameEngine Action Flow"
Cohesion: 0.15
Nodes (7): AgentDecisionRecord, EventBus, GameEngine, start(), Action, DiscardRecord, PlayerId

### Community 5 - "Scoring Rule Config & Patterns"
Cohesion: 0.10
Nodes (34): createScoringRules(), DEFAULT_SCORING_RULES, freezeScoringRules(), GANG_TYPES, JI_KEYS, parseScoringRulesJson5(), PATTERNS, readScoreRecord() (+26 more)

### Community 6 - "GameRoom Realtime Sessions"
Cohesion: 0.17
Nodes (4): GameRoom, randomId(), createStartedRoom(), RoomBindingPayload

### Community 7 - "Online Protocol & Server Entry"
Cohesion: 0.14
Nodes (20): ref_node_url, ref_ws, RoomSeat, trimCommandCache(), ClientCommandEnvelope, ClientCommandType, CommandResultPayload, CreateRoomPayload (+12 more)

### Community 8 - "Engine Agent Interface"
Cohesion: 0.15
Nodes (15): BAO_TING_BONUS, WEIGHTS, AgentDecisionActor, AgentDecisionExecutionStatus, AgentDecisionResponse, AgentDecisionSource, AgentDecisionTriggerMode, AgentPreviousRejection (+7 more)

### Community 9 - "Agent Decision Service"
Cohesion: 0.23
Nodes (11): algorithmRuleVersion(), MahjongLogicDecisionEngine, assertDecisionRequest(), STRATEGIES, actionFingerprint(), createAgentCandidates(), isAgentDecisionResponse(), resolveAgentStrategyConfig() (+3 more)

### Community 10 - "Command Dispatch & Messages"
Cohesion: 0.23
Nodes (13): OnlineServerConfig, isClientCommandEnvelope(), sanitizeNickname(), createOnlineServer(), allowMessage(), assertUnbound(), dispatchCommand(), handleMessage() (+5 more)

### Community 11 - "LLM Model Providers"
Cohesion: 0.22
Nodes (11): buildSystemPrompt(), buildUserPrompt(), AnthropicCompatibleProvider, AnthropicToolUseBlock, FakeProvider, ModelProvider, parseToolDecision(), ProviderDecision (+3 more)

### Community 13 - "Player View Projection"
Cohesion: 0.32
Nodes (10): DecisionSnapshot, GameSessionCallbacks, cloneCards(), createPlayerGameView(), publicPlayer(), selfPlayer(), PlayerGameView, ProjectedGameEvent (+2 more)

### Community 14 - "Room Management"
Cohesion: 0.19
Nodes (5): ref_node_crypto, GameRoomOptions, createRoomCode(), normalizeRoomCode(), RoomManager

### Community 15 - "Agent HTTP Service"
Cohesion: 0.23
Nodes (9): loadAgentServiceConfig(), positiveInteger(), loadRulesMemory(), config, readJson(), sendJson(), server, service (+1 more)

### Community 16 - "Decision Service & Rules Memory"
Cohesion: 0.29
Nodes (7): AgentServiceConfig, MahjongDecisionService, config, makeRequest(), rules, RulesMemory, createAgentDecisionRequest()

### Community 17 - "Prompt & Strategy Profiles"
Cohesion: 0.22
Nodes (8): RULE_VERSION, STRATEGY_DIMENSION_LABELS, STRATEGY_PROFILES, STRATEGY_PROMPTS, STRATEGY_VERSION, StrategyDimension, rules, ref_node_fs_promises

### Community 18 - "GameRoom Test Harness"
Cohesion: 0.33
Nodes (5): RoomConnection, FakeConnection, DecisionRequiredPayload, ServerMessageEnvelope, LiveConnection

### Community 19 - "Fallback Agent Selection"
Cohesion: 0.25
Nodes (5): chooseFallbackCandidate(), score(), tiao1, tong8, tong9

### Community 20 - "Server Configuration"
Cohesion: 0.70
Nodes (4): loadOnlineServerConfig(), nonNegativeInteger(), normalizePath(), positiveInteger()

## Knowledge Gaps
- **66 isolated node(s):** `tiao1`, `tong5`, `tong9`, `WEIGHTS`, `CONSERVATIVE_V2_WEIGHTS` (+61 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 98 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `PlayerId` connect `GameEngine Action Flow` to `Engine Core Types & Events`, `Rules & Card Utilities`, `Settlement & Scoring Tests`, `GameRoom Realtime Sessions`, `Online Protocol & Server Entry`, `Engine Agent Interface`, `Agent Decision Service`, `GameSession Lifecycle`, `Player View Projection`?**
  _High betweenness centrality (0.207) - this node is a cross-community bridge._
- **Why does `Card` connect `Engine Core Types & Events` to `Rules & Card Utilities`, `Settlement & Scoring Tests`, `Agent Strategy Scoring (Guizhou)`, `GameEngine Action Flow`, `Online Protocol & Server Entry`, `Player View Projection`, `Decision Service & Rules Memory`, `Fallback Agent Selection`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `DecisionSnapshot` connect `Player View Projection` to `Engine Core Types & Events`, `Rules & Card Utilities`, `Agent Strategy Scoring (Guizhou)`, `GameEngine Action Flow`, `GameRoom Realtime Sessions`, `Online Protocol & Server Entry`, `Engine Agent Interface`, `Agent Decision Service`, `GameSession Lifecycle`, `Decision Service & Rules Memory`, `GameRoom Test Harness`, `Fallback Agent Selection`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **What connects `tiao1`, `tong5`, `tong9` to the rest of the system?**
  _66 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Engine Core Types & Events` be split into smaller, more focused modules?**
  _Cohesion score 0.055855855855855854 - nodes in this community are weakly interconnected._
- **Should `Rules & Card Utilities` be split into smaller, more focused modules?**
  _Cohesion score 0.07367737747484583 - nodes in this community are weakly interconnected._
- **Should `Settlement & Scoring Tests` be split into smaller, more focused modules?**
  _Cohesion score 0.07377049180327869 - nodes in this community are weakly interconnected._