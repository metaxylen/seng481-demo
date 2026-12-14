import { describe, expect, it } from "vitest";
import { buildInviteUrl, parseInviteRoom } from "./invite";

describe("invite helpers", () => {
  it("builds a join URL with the room query parameter", () => {
    expect(buildInviteUrl("https://meet.example.com/", "sprint-42")).toBe(
      "https://meet.example.com/?room=sprint-42",
    );
  });

  it("encodes spaces and special characters in the room ID", () => {
    const url = buildInviteUrl("http://localhost:3000", "ekip toplantısı");
    expect(parseInviteRoom(new URL(url).search)).toBe("ekip toplantısı");
  });

  it("builds a direct demo URL when demo mode is active", () => {
    expect(buildInviteUrl("http://localhost:3000", "demo", true)).toBe(
      "http://localhost:3000/room/demo?demo=1",
    );
  });

  it("returns an empty string when no room parameter is provided", () => {
    expect(parseInviteRoom("")).toBe("");
    expect(parseInviteRoom("?foo=bar")).toBe("");
  });
});
