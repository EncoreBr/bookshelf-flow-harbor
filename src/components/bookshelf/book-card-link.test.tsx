import type { ReactNode } from "react";
import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { BookCard } from "@/components/bookshelf/reading-ui";
import { routeTree } from "@/routeTree.gen";

// The card link needs a router in context, but no loaders: only the href matters here.
function renderCard(card: ReactNode) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ["/explorar"] }),
    context: { queryClient: new QueryClient() },
  });
  return render(<RouterContextProvider router={router}>{card}</RouterContextProvider>);
}

const book = { title: "Dom Casmurro", author: "Machado de Assis", level: 1 as const };

describe("BookCard como link", () => {
  afterEach(cleanup);

  it("com to, o card inteiro aponta para a página do livro e não há botão Ler agora", () => {
    renderCard(<BookCard {...book} to="dom-casmurro-machado-de-assis" />);
    const link = screen.getByRole("link", { name: /Dom Casmurro/ });
    expect(link).toHaveAttribute("href", "/livro/dom-casmurro-machado-de-assis");
    expect(screen.queryByText("Ler agora")).toBeNull();
  });

  it("sem to, o card continua com o botão Ler agora e sem link", () => {
    renderCard(<BookCard {...book} />);
    expect(screen.getByText("Ler agora")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
