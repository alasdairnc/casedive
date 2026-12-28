// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import App from "../../src/App.jsx";

let auth;
vi.mock("../../src/hooks/useAuth.js", () => ({ useAuth: () => auth }));

const RESULT = {
  summary: "A break-in at night.",
  criminal_code: [{ citation: "s. 348(1)(b)", summary: "Break and enter" }],
  case_law: [],
  civil_law: [],
  charter: [],
  analysis: "",
  suggestions: [],
};

const signedIn = (token) => ({
  user: { id: "u1", email: "a@example.com" },
  token,
  loading: false,
  isAuthEnabled: true,
  signOut: vi.fn(),
});

const callsTo = (path) =>
  fetch.mock.calls.filter(([url]) => String(url).includes(path));
const authOf = ([, init]) => init.headers.Authorization;

async function search() {
  fireEvent.change(screen.getByTestId("scenario-input"), {
    target: { value: "Someone broke in at night" },
  });
  await act(async () => fireEvent.click(screen.getByTestId("research-submit")));
  await waitFor(() => expect(callsTo("/api/verify")).toHaveLength(1));
}

beforeEach(() => {
  window.scrollTo = () => {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) =>
      Response.json(String(url).includes("/api/analyze") ? RESULT : {}),
    ),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("login sent with metered requests", () => {
  it("sends it with the search and the citation check, once", async () => {
    auth = signedIn("tok-1");
    const { rerender } = render(<App />);
    await search();
    expect(authOf(callsTo("/api/analyze")[0])).toBe("Bearer tok-1");
    expect(authOf(callsTo("/api/verify")[0])).toBe("Bearer tok-1");

    auth = signedIn("tok-2");
    await act(async () => rerender(<App />));
    expect(callsTo("/api/verify")).toHaveLength(1);
  });

  it("sends none when signed out", async () => {
    auth = { ...signedIn(null), user: null };
    render(<App />);
    await search();
    expect(authOf(callsTo("/api/analyze")[0])).toBeUndefined();
    expect(authOf(callsTo("/api/verify")[0])).toBeUndefined();
  });
});
