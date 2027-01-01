import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/**
 * Os passeios que a pessoa marcou como favoritos, guardados no navegador.
 *
 * Precisa ser localStorage e não estado em memória: cada link do site é um
 * carregamento de página inteiro (não há roteador de histórico), então a
 * escolha feita em /passeios só chega ao formulário de /contato se estiver
 * gravada. De quebra, quem volta dias depois reencontra a lista.
 *
 * Toda leitura e escrita é protegida: em aba anônima, ou com dados de site
 * bloqueados, o próprio acesso ao localStorage lança — e nesse caso os
 * favoritos apenas deixam de persistir, sem quebrar a página.
 */
const STORAGE_KEY = 'yupara:favoritos';

type FavoritesState = {
  ids: string[];
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
};

function read(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function write(ids: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* sem persistência nesta sessão; a lista em memória continua valendo */
  }
}

const EMPTY: FavoritesState = {
  ids: [],
  isFavorite: () => false,
  toggle: () => {},
  remove: () => {},
  clear: () => {},
};

const FavoritesContext = createContext<FavoritesState>(EMPTY);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(read);

  // 'storage' só dispara nas *outras* abas, que é exatamente o caso a
  // espelhar: favoritar em uma aba e abrir o contato em outra.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== STORAGE_KEY) return;
      setIds(read());
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const value = useMemo<FavoritesState>(() => {
    const update = (next: string[]) => {
      write(next);
      setIds(next);
    };
    return {
      ids,
      isFavorite: (id) => ids.includes(id),
      toggle: (id) => update(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
      remove: (id) => update(ids.filter((item) => item !== id)),
      clear: () => update([]),
    };
  }, [ids]);

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesState {
  return useContext(FavoritesContext);
}
