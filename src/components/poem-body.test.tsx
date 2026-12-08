import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PoemBody } from "./poem-body";

describe("PoemBody", () => {
  it("renders one stanza per block and one span per line", () => {
    const { container } = render(<PoemBody body={"a\nb\n\nc\n"} />);
    const stanzas = container.querySelectorAll("[data-stanza]");
    expect(stanzas).toHaveLength(2);
    expect(stanzas[0].querySelectorAll("[data-line]")).toHaveLength(2);
    expect(container.querySelector("[data-poem]")).toHaveAttribute("data-swell", "on");
  });

  it("renders deliberate emphasis", () => {
    render(<PoemBody body={"a *soft* word\n**loud**"} />);
    expect(screen.getByText("soft").tagName).toBe("EM");
    expect(screen.getByText("loud").tagName).toBe("STRONG");
  });

  it("renders non-emphasis asterisks and markup literally", () => {
    const { container } = render(
      <PoemBody body={"5 * 3 * 2\n*\n<b>bold</b> & co"} />,
    );
    expect(container).toHaveTextContent("5 * 3 * 2");
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector("em")).toBeNull();
    expect(container).toHaveTextContent("<b>bold</b> & co");
  });

  it("turns the water swell off for poems with their own indentation", () => {
    const { container } = render(<PoemBody body={"a\n  b"} />);
    expect(container.querySelector("[data-poem]")).toHaveAttribute("data-swell", "off");
  });

  it("keeps leading whitespace", () => {
    const { container } = render(<PoemBody body={"a\n  b"} />);
    const lines = container.querySelectorAll("[data-line]");
    expect(lines[1].textContent).toBe("  b");
  });
});
