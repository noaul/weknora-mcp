import { describe, expect, it } from "vitest";

import {
  ALLOWED_TOOL_NAMES,
  prepareUpstreamToolCall,
} from "../src/policy.js";

const kbId = "51adf856-2722-4a62-be49-b7d1f2cd20b4";

describe("read-only single-KB tool policy", () => {
  it("exposes only the five approved read tools", () => {
    expect(ALLOWED_TOOL_NAMES).toEqual([
      "hybrid_search",
      "wiki_search",
      "wiki_read_page",
      "wiki_index_view",
      "wiki_graph",
    ]);
  });

  it("injects the fixed KB into hybrid_search", () => {
    expect(
      prepareUpstreamToolCall(
        "hybrid_search",
        { query: "晶界腐蚀", match_count: 8 },
        kbId,
      ),
    ).toEqual({
      name: "hybrid_search",
      arguments: { kb_id: kbId, query: "晶界腐蚀", match_count: 8 },
    });
  });

  it("never forwards a client-controlled kb_id", () => {
    expect(
      prepareUpstreamToolCall(
        "hybrid_search",
        { query: "test", kb_id: "attacker-controlled" },
        kbId,
      ).arguments.kb_id,
    ).toBe(kbId);
  });

  it.each(["knowledge_base_id", "knowledge_base_ids"])(
    "rejects client-controlled %s",
    (field) => {
      expect(() =>
        prepareUpstreamToolCall(
          "hybrid_search",
          { query: "test", [field]: "attacker-controlled" },
          kbId,
        ),
      ).toThrow(/unexpected|knowledge-base/i);
    },
  );

  it("rejects write and unknown tools", () => {
    expect(() =>
      prepareUpstreamToolCall("delete_knowledge_base", { kb_id: kbId }, kbId),
    ).toThrow(/not allowed/i);
  });

  it("forwards wiki_index_view pagination arguments", () => {
    expect(
      prepareUpstreamToolCall(
        "wiki_index_view",
        { limit: 25, page_type: "concept", cursor: "next-1" },
        kbId,
      ),
    ).toEqual({
      name: "wiki_index_view",
      arguments: {
        kb_id: kbId,
        limit: 25,
        page_type: "concept",
        cursor: "next-1",
      },
    });
  });

  it("validates and injects kb_id for wiki_graph", () => {
    expect(
      prepareUpstreamToolCall(
        "wiki_graph",
        { mode: "ego", center: "in718", depth: 2, limit: 200, page_types: "entity,concept" },
        kbId,
      ),
    ).toEqual({
      name: "wiki_graph",
      arguments: {
        kb_id: kbId,
        mode: "ego",
        center: "in718",
        depth: 2,
        limit: 200,
        page_types: "entity,concept",
      },
    });

    expect(() =>
      prepareUpstreamToolCall("wiki_graph", { depth: 4 }, kbId),
    ).toThrow(/unexpected|invalid/i);
    expect(() =>
      prepareUpstreamToolCall("wiki_graph", { mode: "invalid" }, kbId),
    ).toThrow(/unexpected|invalid/i);
  });

  it("rejects unknown arguments instead of silently dropping them", () => {
    expect(() =>
      prepareUpstreamToolCall(
        "wiki_search",
        { query: "alloy", limit: 5, extra: true },
        kbId,
      ),
    ).toThrow(/unexpected/i);
  });
});
