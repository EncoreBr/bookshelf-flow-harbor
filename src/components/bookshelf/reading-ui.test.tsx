import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Chip, normalizeProgress, TabBar } from "./reading-ui";
import { Button } from "@/components/ui/button";

afterEach(cleanup);
describe("Controles de leitura", () => {
  it("alterna a seleção de um chip", () => {
    const change = vi.fn();
    render(<Chip selected onSelectedChange={change}>Romance</Chip>);
    fireEvent.click(screen.getByRole("button"));
    expect(change).toHaveBeenCalledWith(false);
  });
  it("não permite comandos enquanto carrega", () => {
    const click = vi.fn();
    render(<Button loading onClick={click}>Continuar</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(click).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toBeDisabled();
  });
  it("não permite mudar um chip desabilitado", () => {
    const change = vi.fn();
    render(<Chip disabled onSelectedChange={change}>Contos</Chip>);
    fireEvent.click(screen.getByRole("button"));
    expect(change).not.toHaveBeenCalled();
  });
  it("troca a aba pela seleção da leitora", () => {
    const change = vi.fn();
    render(<TabBar active="Início" onChange={change} />);
    fireEvent.click(screen.getByRole("button", { name: "Explorar" }));
    expect(change).toHaveBeenCalledWith("Explorar");
  });
  it("limita o progresso a 0–100", () => {
    expect(normalizeProgress(-10)).toBe(0);
    expect(normalizeProgress(120)).toBe(100);
    expect(normalizeProgress(42)).toBe(42);
  });
});