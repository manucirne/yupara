import { useEffect, useState } from 'react';
import { ApiError, requests } from '../../api';
import type { TripRequest, TripRequestStatus } from '../../api/requests';
import { Button, Field, TextArea } from '../fields';

const STATUS_LABELS: Record<TripRequestStatus, string> = {
  novo: 'Novo',
  respondido: 'Respondido',
  fechado: 'Fechado',
  cancelado: 'Cancelado',
};

const LODGING_LABELS: Record<string, string> = {
  casa: 'Casa de família',
  pousada: 'Pousada',
  indiferente: 'Quer conhecer as duas',
};

function formatDate(value: string): string {
  const [year, month, day] = value.split('-');
  return day ? `${day}/${month}/${year}` : value;
}

function formatWhen(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function datesOf(item: TripRequest): string {
  if (item.date_mode === 'exatas') {
    return `${item.arrival ? formatDate(item.arrival) : 'a definir'} até ${item.departure ? formatDate(item.departure) : 'a definir'}`;
  }
  return item.period ? `${item.period} (estimado)` : 'a combinar';
}

function whatsappLink(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}`;
}

/**
 * Pedidos que chegaram pelo formulário de contato.
 *
 * Fica fora do rascunho do admin (o botão Salvar): cada mudança de situação
 * ou anotação é gravada na hora, porque não é conteúdo do site.
 */
export function RequestsSection() {
  const [items, setItems] = useState<TripRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'abertos' | 'todos'>('abertos');

  async function load() {
    setError(null);
    try {
      setItems(await requests.listTripRequests());
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? 'Sua sessão expirou. Saia e entre de novo.' : 'Não foi possível carregar os pedidos.');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const visible = (items ?? []).filter((item) => filter === 'todos' || item.status === 'novo' || item.status === 'respondido');
  const selected = items?.find((item) => item.id === selectedId) ?? null;
  const replace = (next: TripRequest) => setItems((current) => (current ?? []).map((item) => (item.id === next.id ? next : item)));

  return (
    <div className="collection">
      <div className="collection-head">
        <h2>Pedidos</h2>
        <Button onClick={() => void load()}>Atualizar</Button>
      </div>

      <div className="requests-filter" role="group" aria-label="Quais pedidos mostrar">
        <button type="button" className={filter === 'abertos' ? 'is-active' : ''} onClick={() => setFilter('abertos')}>
          Em aberto
        </button>
        <button type="button" className={filter === 'todos' ? 'is-active' : ''} onClick={() => setFilter('todos')}>
          Todos
        </button>
      </div>

      {error && <p className="notice notice-error">{error}</p>}
      {!items && !error && <p className="collection-empty">Carregando…</p>}
      {items && !visible.length && (
        <p className="collection-empty">
          {filter === 'abertos' ? 'Nenhum pedido em aberto.' : 'Nenhum pedido ainda.'} Os pedidos chegam aqui quando alguém usa o
          formulário da página de contato.
        </p>
      )}

      {!!visible.length && (
        <ul className="collection-list">
          {visible.map((item) => (
            <li key={item.id} className={`collection-item${item.id === selectedId ? ' is-selected' : ''}`}>
              <button type="button" className="collection-open" onClick={() => setSelectedId(item.id)}>
                <strong>
                  {item.name}
                  <span className={`badge badge-${item.status}`}>{STATUS_LABELS[item.status]}</span>
                </strong>
                <small>
                  {formatWhen(item.created_at)} · {item.people} {item.people === 1 ? 'pessoa' : 'pessoas'} · {datesOf(item)}
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}

      {selected && (
        <RequestDetail
          key={selected.id}
          item={selected}
          onSaved={replace}
          onDeleted={(id) => {
            setItems((current) => (current ?? []).filter((item) => item.id !== id));
            setSelectedId(null);
          }}
        />
      )}
    </div>
  );
}

function RequestDetail({
  item,
  onSaved,
  onDeleted,
}: {
  item: TripRequest;
  onSaved: (item: TripRequest) => void;
  onDeleted: (id: string) => void;
}) {
  const [note, setNote] = useState(item.note);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const whatsapp = whatsappLink(item.phone);

  async function save(changes: { status?: TripRequestStatus; note?: string }) {
    setBusy(true);
    setError(null);
    try {
      onSaved(await requests.updateTripRequest(item.id, changes));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Apagar o pedido de ${item.name}? Use quando a pessoa pedir para apagar os dados dela. Não dá para desfazer.`)) return;
    setBusy(true);
    try {
      await requests.deleteTripRequest(item.id);
      onDeleted(item.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível apagar.');
      setBusy(false);
    }
  }

  return (
    <section className="editor-form request-detail">
      <div className="editor-form-head">
        <h3>{item.name}</h3>
        <small>{formatWhen(item.created_at)}</small>
      </div>

      <dl className="request-facts">
        <dt>E-mail</dt>
        <dd><a href={`mailto:${item.email}`}>{item.email}</a></dd>
        {item.phone && (
          <>
            <dt>Telefone</dt>
            <dd>{whatsapp ? <a href={whatsapp} target="_blank" rel="noreferrer">{item.phone}</a> : item.phone}</dd>
          </>
        )}
        <dt>Mandou por</dt>
        <dd>{item.channel === 'whatsapp' ? 'WhatsApp' : 'E-mail'}</dd>
        <dt>Datas</dt>
        <dd>{datesOf(item)}</dd>
        <dt>Dias</dt>
        <dd>{item.nights}</dd>
        <dt>Pessoas</dt>
        <dd>{item.people}</dd>
        <dt>Hospedagem</dt>
        <dd>{LODGING_LABELS[item.lodging] ?? item.lodging}</dd>
        <dt>Alimentação</dt>
        <dd>{item.diet || 'nenhuma restrição'}</dd>
        <dt>Passeios</dt>
        <dd>{item.tours.length ? item.tours.map((tour) => tour.title).join(', ') : 'nenhum favorito'}</dd>
      </dl>

      {item.message && <p className="request-message">{item.message}</p>}

      <Field label="Situação">
        <select
          className="control"
          value={item.status}
          disabled={busy}
          onChange={(event) => void save({ status: event.target.value as TripRequestStatus })}
        >
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </Field>

      <Field label="Anotação da equipe" hint="Só a equipe vê. Ex.: quem respondeu, o que ficou combinado.">
        <TextArea value={note} onChange={setNote} rows={3} />
      </Field>

      {error && <p className="notice notice-error">{error}</p>}

      <div className="request-actions">
        <Button variant="primary" onClick={() => void save({ note })} disabled={busy || note === item.note}>
          Salvar anotação
        </Button>
        <Button variant="danger" onClick={() => void remove()} disabled={busy}>
          Apagar pedido
        </Button>
      </div>
    </section>
  );
}
