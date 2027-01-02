import { API_URL, request } from './client';

export type TripRequestStatus = 'novo' | 'respondido' | 'fechado' | 'cancelado';

export type TripRequestInput = {
  name: string;
  email: string;
  phone: string;
  channel: 'whatsapp' | 'email';
  date_mode: 'estimadas' | 'exatas';
  arrival: string;
  departure: string;
  period: string;
  nights: number;
  people: number;
  lodging: 'pousada' | 'casa' | 'indiferente';
  tour_ids: string[];
  diet: string;
  message: string;
  consent: boolean;
  /** Campo-isca: fica escondido das pessoas e só robôs preenchem. */
  website: string;
};

export type TripRequest = Omit<TripRequestInput, 'tour_ids' | 'consent' | 'website'> & {
  id: string;
  created_at: string;
  status: TripRequestStatus;
  note: string;
  tours: { id: string; title: string }[];
  consent_at: string;
};

/**
 * Guarda o pedido sem segurar a página.
 *
 * `keepalive` deixa a requisição terminar mesmo quando o envio por e-mail
 * troca de página logo em seguida. Não há await: o WhatsApp precisa abrir no
 * mesmo clique, senão o navegador bloqueia a janela. Se falhar, a mensagem
 * pronta sai do mesmo jeito; só não aparece no admin.
 */
export function saveTripRequest(input: TripRequestInput): void {
  try {
    void fetch(`${API_URL}/api/pedidos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Navegador antigo sem keepalive: segue sem guardar.
  }
}

export function listTripRequests(): Promise<TripRequest[]> {
  return request<TripRequest[]>('/api/admin/pedidos');
}

export function updateTripRequest(id: string, changes: { status?: TripRequestStatus; note?: string }): Promise<TripRequest> {
  return request<TripRequest>(`/api/admin/pedidos/${encodeURIComponent(id)}`, { method: 'PUT', body: changes });
}

export function deleteTripRequest(id: string): Promise<void> {
  return request<void>(`/api/admin/pedidos/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
