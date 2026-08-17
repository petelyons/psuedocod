import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import Home from "./page";

describe("Home", () => {
  it("renders the project name", () => {
    render(<Home />);

    expect(
      screen.getByRole("heading", { name: "psuedocod" }),
    ).toBeInTheDocument();
  });

  it("renders the specimen image at its natural dimensions", () => {
    render(<Home />);

    const image = screen.getByRole("img", { name: /atlantic cod/i });

    expect(image).toHaveAttribute("width", "1672");
    expect(image).toHaveAttribute("height", "941");
  });
});
