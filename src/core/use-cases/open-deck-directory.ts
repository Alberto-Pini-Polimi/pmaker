import type { DeckRepository, DeckWorkspace } from "../ports/deck-repository";

export function openDeckDirectory(repository: DeckRepository): Promise<DeckWorkspace> {
  return repository.openDirectory();
}
